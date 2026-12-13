-- 0088_modo_solo.sql
-- Trivia y Ruleta contra la computadora (/juegos/solo/*). Van aparte de las
-- salas en línea para que sus puntos nunca entren a tabla_posiciones ni a
-- los Campeones de la semana.
--
-- `estado` guarda la respuesta correcta y la frase secreta: solo el
-- servidor (service role) puede leer esta tabla.

CREATE TABLE solo_partidas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  juego TEXT NOT NULL CHECK (juego IN ('trivia', 'ruleta')),
  dificultad TEXT NOT NULL CHECK (dificultad IN ('facil', 'normal', 'dificil')),
  status TEXT NOT NULL DEFAULT 'jugando' CHECK (status IN ('jugando', 'terminada', 'abandonada')),
  estado JSONB NOT NULL,
  -- Sube en cada jugada; evita que dos toques a la vez se pisen.
  version INT NOT NULL DEFAULT 1,
  -- Trivia: ids de las preguntas que salieron. Ruleta: claves de las frases.
  preguntas TEXT[] NOT NULL DEFAULT '{}',
  -- Puntos para la tabla Solo (ya multiplicados). Solo al terminar.
  puntos INT NOT NULL DEFAULT 0 CHECK (puntos >= 0),
  gano BOOLEAN,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  terminada_en TIMESTAMPTZ
);

-- Una partida en curso por persona y juego.
CREATE UNIQUE INDEX idx_solo_partidas_en_curso ON solo_partidas (user_id, juego) WHERE status = 'jugando';
CREATE INDEX idx_solo_partidas_historial ON solo_partidas (user_id, juego, created_at DESC);
CREATE INDEX idx_solo_partidas_tabla ON solo_partidas (juego, user_id) WHERE status = 'terminada';

ALTER TABLE solo_partidas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON solo_partidas FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON solo_partidas TO service_role;

CREATE VIEW solo_tabla_posiciones
WITH (security_invoker = true) AS
SELECT
  s.juego,
  s.user_id,
  p.display_name     AS nombre,
  p.avatar_url,
  SUM(s.puntos)::INT AS puntos_totales,
  COUNT(*)::INT      AS partidas
FROM solo_partidas s
JOIN profiles p ON p.id = s.user_id
WHERE s.status = 'terminada'
GROUP BY s.juego, s.user_id, p.display_name, p.avatar_url;

REVOKE ALL ON solo_tabla_posiciones FROM anon, authenticated;
GRANT SELECT ON solo_tabla_posiciones TO service_role;
