-- 0087_tutora_frances.sql
-- Tutora de Idiomas: francés además de inglés.
--
-- Cada conversación, frase de pronunciación, intento y reto lleva su idioma
-- ('en' o 'fr'). Todo lo que ya existe queda como 'en'. Los límites diarios
-- (mensajes y voz) son COMPARTIDOS entre idiomas: las RPC de consumo no
-- cambian. La racha cuenta los días de cualquier idioma.
--
-- Solo agrega columnas y cambia las llaves de los retos (un reto por día y
-- por idioma). No borra datos.

-- ── Columnas idioma ──────────────────────────────────────────────────────
ALTER TABLE english_perfiles
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_mensajes
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_prueba_mensajes
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_pron_frases
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_pron_intentos
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_prueba_voz_intentos
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));

CREATE INDEX IF NOT EXISTS idx_english_mensajes_user_idioma
  ON english_mensajes (user_id, idioma, modo, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_english_pron_frases_cola_idioma
  ON english_pron_frases (user_id, idioma, nivel, mostrada_at, created_at);

-- ── Retos: uno por día y por idioma ──────────────────────────────────────
ALTER TABLE english_retos_completados DROP CONSTRAINT IF EXISTS english_retos_completados_dia_fkey;

ALTER TABLE english_retos
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_retos DROP CONSTRAINT IF EXISTS english_retos_pkey;
ALTER TABLE english_retos ADD CONSTRAINT english_retos_pkey PRIMARY KEY (dia, idioma);

ALTER TABLE english_retos_completados
  ADD COLUMN IF NOT EXISTS idioma TEXT NOT NULL DEFAULT 'en' CHECK (idioma IN ('en', 'fr'));
ALTER TABLE english_retos_completados DROP CONSTRAINT IF EXISTS english_retos_completados_pkey;
ALTER TABLE english_retos_completados
  ADD CONSTRAINT english_retos_completados_pkey PRIMARY KEY (user_id, dia, idioma);
ALTER TABLE english_retos_completados
  ADD CONSTRAINT english_retos_completados_reto_fkey
  FOREIGN KEY (dia, idioma) REFERENCES english_retos (dia, idioma) ON DELETE CASCADE;

-- ── Pasar la prueba a la cuenta: ahora conserva el idioma ────────────────
CREATE OR REPLACE FUNCTION english_prueba_reclamar(p_anon UUID, p_user UUID)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_n INT;
BEGIN
  UPDATE english_prueba_visitantes
     SET user_id = p_user, reclamado_at = now()
   WHERE anon_id = p_anon AND user_id IS NULL AND usados > 0;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  INSERT INTO english_mensajes (user_id, modo, role, content, created_at, de_prueba, idioma)
  SELECT p_user, 'conversacion', m.role, m.content, m.created_at, true, m.idioma
    FROM english_prueba_mensajes m
   WHERE m.anon_id = p_anon;
  GET DIAGNOSTICS v_n = ROW_COUNT;

  DELETE FROM english_prueba_mensajes WHERE anon_id = p_anon;

  RETURN v_n;
END;
$$;

REVOKE ALL ON FUNCTION english_prueba_reclamar(UUID, UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION english_prueba_reclamar(UUID, UUID) TO service_role;
