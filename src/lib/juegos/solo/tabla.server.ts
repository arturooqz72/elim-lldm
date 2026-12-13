// src/lib/juegos/solo/tabla.server.ts
import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import type { FilaPosicion } from "@/types";
import type { JuegoSolo } from "./config";

/**
 * Tabla de posiciones del modo Solo (vista solo_tabla_posiciones, 0088).
 * Aparte de getTablaPosiciones(), que es solo de partidas en línea. Si algo
 * falla devuelve [] para que /juegos no se caiga por un ranking.
 */
export async function getTablaSolo(juego: JuegoSolo, limite = 5): Promise<FilaPosicion[]> {
  const service = await createServiceClient();
  const { data, error } = await service
    .from("solo_tabla_posiciones")
    .select("user_id, nombre, avatar_url, puntos_totales, partidas")
    .eq("juego", juego)
    .order("puntos_totales", { ascending: false })
    .order("partidas", { ascending: true })
    .order("nombre", { ascending: true })
    .limit(limite);
  if (error) {
    console.error("[solo] No se pudo leer la tabla:", error.message);
    return [];
  }
  return (data ?? []) as FilaPosicion[];
}
