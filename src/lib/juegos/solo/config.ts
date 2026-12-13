// src/lib/juegos/solo/config.ts
//
// Reglas del modo Solo (Trivia y Ruleta contra la computadora). Aquí no hay
// nada secreto: lo usan el servidor, las pantallas y las reglas.
import { DIFICULTADES_ORDEN, type Dificultad } from "@/lib/juegos/ahorcado-dificultad";

export { DIFICULTADES_ORDEN, esDificultad, type Dificultad } from "@/lib/juegos/ahorcado-dificultad";

export type JuegoSolo = "trivia" | "ruleta";

export const NOMBRE_RIVAL = "Computadora 🤖";

export interface NivelSolo {
  nombre: string;
  /** Trivia: probabilidad de que la computadora acierte. */
  triviaAcierto: number;
  /** Ruleta: parte de la frase que debe ver para resolver. */
  ruletaResuelve: number;
  /** Ruleta: qué tan seguido escoge la letra más común (si no, una al azar). */
  ruletaBuenaLetra: number;
  /** Por cuánto se multiplican tus puntos en la tabla Solo. */
  multiplicador: number;
}

export const NIVELES_SOLO: Record<Dificultad, NivelSolo> = {
  facil: { nombre: "Fácil", triviaAcierto: 0.45, ruletaResuelve: 0.9, ruletaBuenaLetra: 0.3, multiplicador: 1 },
  normal: { nombre: "Normal", triviaAcierto: 0.65, ruletaResuelve: 0.75, ruletaBuenaLetra: 0.65, multiplicador: 2 },
  dificil: { nombre: "Difícil", triviaAcierto: 0.85, ruletaResuelve: 0.6, ruletaBuenaLetra: 1, multiplicador: 3 },
};

export const TRIVIA_SOLO_PREGUNTAS = 10;
/** Margen por la conexión: una respuesta que salió a tiempo no se pierde. */
export const TRIVIA_SOLO_GRACIA_MS = 1500;
export const RULETA_SOLO_RONDAS = 3;

/** En la Liga, una partida Solo da la mitad que en línea. */
export const LIGA_SOLO_FACTOR = 0.5;
export const LIGA_SOLO_MAX_POR_PARTIDA = 10;

export function puntosTablaSolo(puntos: number, dificultad: Dificultad): number {
  return Math.max(0, puntos) * NIVELES_SOLO[dificultad].multiplicador;
}

/** `enLinea`: los puntos de Liga que daría la misma partida en línea. */
export function puntosLigaSolo(enLinea: number): number {
  return Math.min(LIGA_SOLO_MAX_POR_PARTIDA, Math.floor(Math.max(0, enLinea) * LIGA_SOLO_FACTOR));
}

export function descripcionNivel(juego: JuegoSolo, d: Dificultad): string {
  const n = NIVELES_SOLO[d];
  const rival =
    juego === "trivia"
      ? `La computadora acierta ${Math.round(n.triviaAcierto * 100)} de cada 100.`
      : `La computadora resuelve al ver el ${Math.round(n.ruletaResuelve * 100)}% de la frase.`;
  return `${rival} Tus puntos valen x${n.multiplicador}.`;
}

export const NIVELES_ORDEN = DIFICULTADES_ORDEN;
