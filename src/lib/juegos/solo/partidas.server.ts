// src/lib/juegos/solo/partidas.server.ts
// Lectura y escritura de solo_partidas (0088). El estado completo nunca
// sale de aquí hacia el navegador: lleva la respuesta y la frase.
import "server-only";
import { after } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { registrarPuntosLiga } from "@/lib/liga/registrar.server";
import { puntosLigaSolo, type Dificultad, type JuegoSolo } from "./config";
import type { FinSolo } from "./tipos";

export interface PartidaSolo<E> {
  id: string;
  user_id: string;
  juego: JuegoSolo;
  dificultad: Dificultad;
  status: "jugando" | "terminada" | "abandonada";
  estado: E;
  version: number;
  preguntas: string[];
}

export interface ErrorSolo {
  error: string;
  status: number;
}

const COLUMNAS = "id, user_id, juego, dificultad, status, estado, version, preguntas";
/** Partidas anteriores que se revisan para no repetir preguntas. */
const HISTORIAL = 60;

export const SIN_PARTIDA: ErrorSolo = { error: "No hay una partida en curso. Recarga la página.", status: 409 };

export async function partidaEnCurso<E>(userId: string, juego: JuegoSolo): Promise<PartidaSolo<E> | null> {
  const service = await createServiceClient();
  const { data, error } = await service
    .from("solo_partidas")
    .select(COLUMNAS)
    .eq("user_id", userId)
    .eq("juego", juego)
    .eq("status", "jugando")
    .maybeSingle();
  if (error) console.error("[solo] No se pudo leer la partida:", error.message);
  return (data as PartidaSolo<E> | null) ?? null;
}

/** Preguntas o frases de sus partidas anteriores, de la más nueva a la más vieja. */
export async function yaSalieron(userId: string, juego: JuegoSolo): Promise<string[]> {
  const service = await createServiceClient();
  const { data } = await service
    .from("solo_partidas")
    .select("preguntas")
    .eq("user_id", userId)
    .eq("juego", juego)
    .order("created_at", { ascending: false })
    .limit(HISTORIAL);
  return [...new Set(((data ?? []) as Array<{ preguntas: string[] }>).flatMap((f) => [...f.preguntas].reverse()))];
}

/** Empieza una partida nueva; la que estuviera a medias queda abandonada y no suma. */
export async function crearPartida<E>(
  userId: string,
  juego: JuegoSolo,
  dificultad: Dificultad,
  estado: E,
  preguntas: string[]
): Promise<PartidaSolo<E> | ErrorSolo> {
  const service = await createServiceClient();
  const { error: cerrarError } = await service
    .from("solo_partidas")
    .update({ status: "abandonada", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("juego", juego)
    .eq("status", "jugando");
  if (cerrarError) {
    console.error("[solo] No se pudo cerrar la partida anterior:", cerrarError.message);
    return { error: "No se pudo empezar la partida", status: 500 };
  }
  const { data, error } = await service
    .from("solo_partidas")
    .insert({ user_id: userId, juego, dificultad, estado, preguntas })
    .select(COLUMNAS)
    .single();
  if (data) return data as PartidaSolo<E>;
  // 23505: otro toque de la misma cuenta la creó primero. Se usa esa.
  if (error?.code === "23505") {
    const ganadora = await partidaEnCurso<E>(userId, juego);
    if (ganadora) return ganadora;
  }
  console.error("[solo] No se pudo crear la partida:", error?.message);
  return { error: "No se pudo empezar la partida", status: 500 };
}

/**
 * Guarda una jugada solo si nadie más movió la partida desde que se leyó.
 * Con `fin` la cierra y suma a la tabla y a la Liga; como el cierre pasa por
 * la misma guarda de `version`, una partida solo puede sumar una vez.
 */
export async function guardarJugada<E>(
  partida: PartidaSolo<E>,
  estado: E,
  cambios: { preguntas?: string[]; fin?: FinSolo | null; ligaEnLinea?: number } = {}
): Promise<ErrorSolo | null> {
  const service = await createServiceClient();
  const ahora = new Date().toISOString();
  const { fin, preguntas } = cambios;
  const { data, error } = await service
    .from("solo_partidas")
    .update({
      estado,
      version: partida.version + 1,
      updated_at: ahora,
      ...(preguntas ? { preguntas } : {}),
      ...(fin
        ? { status: "terminada", puntos: fin.puntosTabla, gano: fin.resultado === "gano", terminada_en: ahora }
        : {}),
    })
    .eq("id", partida.id)
    .eq("version", partida.version)
    .eq("status", "jugando")
    .select("id");
  if (error) {
    console.error("[solo] No se pudo guardar la jugada:", error.message);
    return { error: "No se pudo guardar la jugada", status: 500 };
  }
  if (!data || data.length === 0) {
    return { error: "La partida cambió en otra pestaña. Recarga la página.", status: 409 };
  }

  if (fin) {
    const puntos = puntosLigaSolo(cambios.ligaEnLinea ?? 0);
    const ref = `solo:${partida.id}`;
    after(() =>
      registrarPuntosLiga({ jugador: partida.user_id, juego: partida.juego, puntos, partidaRef: ref, eventoRef: ref })
    );
  }
  return null;
}
