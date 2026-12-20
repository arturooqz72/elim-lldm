import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { loadRoundState } from "@/lib/ruleta/estado-ronda.server";

export const dynamic = "force-dynamic";

/**
 * Estado actual de la sala para resincronizar a un jugador que se perdió
 * un aviso en vivo. No revela la frase mientras la ronda sigue en juego.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ codigo: string }> }
) {
  const { codigo } = await params;
  const service = await createServiceClient();

  const { data: sala } = await service
    .from("ruleta_salas")
    .select("id, status, ronda_actual, rondas_totales, turno_jugador_id, turno_termina_en, ronda_fin_termina_en, puede_consonante, giro_usado")
    .eq("codigo", codigo.toUpperCase())
    .maybeSingle();

  if (!sala) return NextResponse.json({ error: "Sala no encontrada" }, { status: 404 });

  const round = await loadRoundState(sala);
  return NextResponse.json(
    { status: sala.status, round },
    { headers: { "Cache-Control": "no-store" } }
  );
}
