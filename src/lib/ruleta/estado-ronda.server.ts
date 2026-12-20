import "server-only";

import { createServiceClient } from "@/lib/supabase/server";
import { buildBoardShape } from "./game.server";
import type { RoundState } from "@/components/ruleta/RuletaRoom";

interface SalaParaRonda {
  id: string;
  status: string;
  ronda_actual: number;
  rondas_totales: number;
  turno_jugador_id: string | null;
  turno_termina_en: string | null;
  ronda_fin_termina_en: string | null;
  puede_consonante: boolean;
  giro_usado: boolean;
}

/**
 * Reconstruye desde la base el estado de la ronda en curso. Lo usan la
 * página (al cargar/recargar) y /estado (cuando un jugador se perdió un
 * aviso en vivo, p. ej. el ROUND_START de la ronda 2, y su pantalla se
 * quedó en "Ronda terminada" sin tablero). La frase solo se incluye cuando
 * la ronda ya terminó.
 */
export async function loadRoundState(sala: SalaParaRonda): Promise<RoundState | null> {
  if (sala.status !== "playing" && sala.status !== "ronda_fin") return null;

  const service = await createServiceClient();
  const { data: ronda } = await service
    .from("ruleta_rondas")
    .select("categoria, frase, letras_adivinadas")
    .eq("sala_id", sala.id)
    .eq("ronda_numero", sala.ronda_actual)
    .maybeSingle();

  if (!ronda) return null;

  const letrasProbadas = ronda.letras_adivinadas as string[];
  return {
    ronda: sala.ronda_actual,
    totalRondas: sala.rondas_totales,
    categoria: ronda.categoria,
    board: buildBoardShape(ronda.frase, letrasProbadas),
    letrasProbadas,
    turnoJugadorId: sala.turno_jugador_id,
    turnoTerminaEn: sala.turno_termina_en ? new Date(sala.turno_termina_en).getTime() : null,
    rondaFinTerminaEn: sala.ronda_fin_termina_en ? new Date(sala.ronda_fin_termina_en).getTime() : null,
    puedeConsonante: sala.puede_consonante,
    giroUsado: sala.giro_usado,
    mensaje: sala.status === "ronda_fin" ? "Ronda terminada." : "Partida en curso.",
    frase: sala.status === "ronda_fin" ? ronda.frase : undefined,
    spinToSegment: null,
  };
}
