// src/lib/juegos/solo/ruleta.server.ts
import "server-only";
import { phraseKey, pickPuzzle, PUZZLES } from "@/lib/ruleta/puzzles.server";
import type { Dificultad } from "./config";
import { crearPartida, guardarJugada, partidaEnCurso, SIN_PARTIDA, yaSalieron, type ErrorSolo } from "./partidas.server";
import {
  elegirLetra,
  girar,
  jugarRival,
  nuevaRuleta,
  resolver,
  ruletaPublica,
  ruletaTerminada,
  siguienteRonda,
  type EstadoRuleta,
  type FraseSolo,
  type Resultado,
} from "./ruleta-logica";
import { finDePartida } from "./trivia-logica";
import type { JugadaRuleta, RuletaSoloPublica } from "./tipos";

export interface RespuestaRuleta {
  estado: RuletaSoloPublica;
  jugada: JugadaRuleta | null;
}

export type AccionRuleta =
  | { accion: "girar" }
  | { accion: "letra"; letra: string }
  | { accion: "resolver"; respuesta: string }
  | { accion: "rival" };

/** Al dar la vuelta al banco, se evitan las frases más recientes (la mitad). */
async function elegirFrase(
  userId: string,
  enEstaPartida: string[],
  categoria: string | null
): Promise<{ frase: FraseSolo; clave: string }> {
  const anteriores = await yaSalieron(userId, "ruleta");
  const todas = new Set([...enEstaPartida, ...anteriores]);
  const usadas =
    todas.size < PUZZLES.length
      ? [...todas]
      : [...new Set([...enEstaPartida, ...anteriores.slice(0, Math.floor(PUZZLES.length / 2))])];
  const { puzzle } = pickPuzzle(usadas, categoria);
  return { frase: { categoria: puzzle.category, frase: puzzle.phrase.toUpperCase() }, clave: phraseKey(puzzle) };
}

export async function ruletaEnCurso(userId: string): Promise<RuletaSoloPublica | null> {
  const p = await partidaEnCurso<EstadoRuleta>(userId, "ruleta");
  return p ? ruletaPublica(p.estado, p.dificultad) : null;
}

export async function empezarRuleta(userId: string, dificultad: Dificultad): Promise<RespuestaRuleta | ErrorSolo> {
  const { frase, clave } = await elegirFrase(userId, [], null);
  const p = await crearPartida(userId, "ruleta", dificultad, nuevaRuleta(frase), [clave]);
  return "error" in p ? p : { estado: ruletaPublica(p.estado, p.dificultad), jugada: null };
}

function aplicar(estado: EstadoRuleta, a: AccionRuleta, dificultad: Dificultad): Resultado {
  switch (a.accion) {
    case "girar":
      return girar(estado, "yo");
    case "letra":
      return elegirLetra(estado, "yo", a.letra);
    case "resolver":
      return resolver(estado, "yo", a.respuesta);
    case "rival":
      return jugarRival(estado, dificultad);
  }
}

export async function jugarRuleta(userId: string, accion: AccionRuleta): Promise<RespuestaRuleta | ErrorSolo> {
  const p = await partidaEnCurso<EstadoRuleta>(userId, "ruleta");
  if (!p) return SIN_PARTIDA;
  const r = aplicar(p.estado, accion, p.dificultad);
  if ("error" in r) return { error: r.error, status: 400 };
  const fin = ruletaTerminada(r.estado) ? finDePartida(r.estado.marcador, p.dificultad) : null;
  const error = await guardarJugada(p, r.estado, { fin, ligaEnLinea: r.estado.ligaEnLinea });
  return error ?? { estado: ruletaPublica(r.estado, p.dificultad), jugada: r.jugada };
}

export async function siguienteRondaRuleta(userId: string): Promise<RespuestaRuleta | ErrorSolo> {
  const p = await partidaEnCurso<EstadoRuleta>(userId, "ruleta");
  if (!p) return SIN_PARTIDA;
  if (p.estado.fase !== "ronda_fin") return { estado: ruletaPublica(p.estado, p.dificultad), jugada: null };
  const { frase, clave } = await elegirFrase(userId, p.preguntas, p.estado.categoria);
  const estado = siguienteRonda(p.estado, frase);
  const error = await guardarJugada(p, estado, { preguntas: [...p.preguntas, clave] });
  return error ?? { estado: ruletaPublica(estado, p.dificultad), jugada: null };
}
