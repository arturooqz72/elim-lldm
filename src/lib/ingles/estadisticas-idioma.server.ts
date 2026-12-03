// src/lib/ingles/estadisticas-idioma.server.ts
// Uso por idioma de la Tutora de Idiomas para /admin/ingles: mensajes que
// mandaron (chat, reto y prueba sin cuenta) y cuántas personas, sin admins.
// Solo servidor (service role).

import type { SupabaseClient } from "@supabase/supabase-js";
import { IDIOMAS, type Idioma } from "./idiomas";

export interface UsoIdioma {
  idioma: Idioma;
  /** Mensajes que mandaron las personas con cuenta (chat y reto). */
  mensajes: number;
  /** Personas con cuenta que escribieron en ese idioma. */
  personas: number;
  /** Mensajes de la prueba sin cuenta (los que no han pasado a una cuenta). */
  mensajesPrueba: number;
  /** Intentos de voz con cuenta (chat + modo Pronunciación). */
  intentosVoz: number;
}

const TOPE = 20_000;

export async function leerUsoPorIdioma(supabase: SupabaseClient, numDias: number): Promise<UsoIdioma[]> {
  const desde = new Date(Date.now() - numDias * 86_400_000).toISOString();
  const { data: admins } = await supabase.from("profiles").select("id").eq("role", "admin");
  const excluir = new Set(((admins ?? []) as { id: string }[]).map((a) => a.id));

  return Promise.all(
    IDIOMAS.map(async (idioma): Promise<UsoIdioma> => {
      const [{ data: mensajes }, { data: prueba }, { data: voz }] = await Promise.all([
        supabase
          .from("english_mensajes")
          .select("user_id")
          .eq("idioma", idioma)
          .eq("role", "user")
          .gte("created_at", desde)
          .limit(TOPE),
        supabase
          .from("english_prueba_mensajes")
          .select("id")
          .eq("idioma", idioma)
          .eq("role", "user")
          .gte("created_at", desde)
          .limit(TOPE),
        supabase.from("english_pron_intentos").select("user_id").eq("idioma", idioma).gte("created_at", desde).limit(TOPE),
      ]);
      const propios = ((mensajes ?? []) as { user_id: string }[]).filter((m) => !excluir.has(m.user_id));
      return {
        idioma,
        mensajes: propios.length,
        personas: new Set(propios.map((m) => m.user_id)).size,
        mensajesPrueba: (prueba ?? []).length,
        intentosVoz: ((voz ?? []) as { user_id: string }[]).filter((v) => !excluir.has(v.user_id)).length,
      };
    }),
  );
}
