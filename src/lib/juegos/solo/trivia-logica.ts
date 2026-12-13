// src/lib/juegos/solo/trivia-logica.ts
// Trivia contra la computadora: lógica sin base de datos. `azar` se recibe
// como parámetro para poder probarla.
import "server-only";
import type { AnswerOption } from "@/types";
import { LIGA_PUNTOS } from "@/lib/liga/config";
import { ROUND_SECONDS } from "@/lib/arena-publica/config";
import { puntosDeRespuesta } from "@/lib/arena-publica/puntos.server";
import {
  NIVELES_SOLO,
  puntosTablaSolo,
  TRIVIA_SOLO_GRACIA_MS,
  TRIVIA_SOLO_PREGUNTAS,
  type Dificultad,
} from "./config";
import type { FinSolo, Marcador, TriviaSoloPublica } from "./tipos";

const ROUND_MS = ROUND_SECONDS * 1000;
const RIVAL_MIN_MS = 3000;
const RIVAL_MAX_MS = 12000;

export interface PreguntaSolo {
  id: string;
  pregunta: string;
  opciones: Record<AnswerOption, string>;
  correcta: AnswerOption;
  referencia: string | null;
  categoria: string | null;
}

export interface EstadoTrivia {
  fase: "pregunta" | "revelada";
  orden: number;
  actual: PreguntaSolo;
  /** Hora del servidor (ms) en que se entregó la pregunta. */
  inicio: number;
  marcador: Marcador;
  correctas: number;
  ultima: { mia: AnswerOption | null; misPuntos: number; rivalAcerto: boolean; rivalPuntos: number } | null;
}

export function nuevaTrivia(pregunta: PreguntaSolo, ahora: number): EstadoTrivia {
  return {
    fase: "pregunta",
    orden: 1,
    actual: pregunta,
    inicio: ahora,
    marcador: { yo: 0, rival: 0 },
    correctas: 0,
    ultima: null,
  };
}

/** `respuesta` null = se acabó el tiempo. */
export function responderTrivia(
  e: EstadoTrivia,
  respuesta: AnswerOption | null,
  dificultad: Dificultad,
  ahora: number,
  azar: () => number = Math.random
): EstadoTrivia {
  if (e.fase !== "pregunta") return e;
  const tiempo = ahora - e.inicio;
  const mia = tiempo > ROUND_MS + TRIVIA_SOLO_GRACIA_MS ? null : respuesta;
  const acerte = mia !== null && mia === e.actual.correcta;
  const misPuntos = puntosDeRespuesta(acerte, tiempo);

  const rivalAcerto = azar() < NIVELES_SOLO[dificultad].triviaAcierto;
  const rivalPuntos = puntosDeRespuesta(rivalAcerto, RIVAL_MIN_MS + azar() * (RIVAL_MAX_MS - RIVAL_MIN_MS));

  return {
    ...e,
    fase: "revelada",
    marcador: { yo: e.marcador.yo + misPuntos, rival: e.marcador.rival + rivalPuntos },
    correctas: e.correctas + (acerte ? 1 : 0),
    ultima: { mia, misPuntos, rivalAcerto, rivalPuntos },
  };
}

export function siguienteTrivia(e: EstadoTrivia, pregunta: PreguntaSolo, ahora: number): EstadoTrivia {
  return { ...e, fase: "pregunta", orden: e.orden + 1, actual: pregunta, inicio: ahora, ultima: null };
}

export function triviaTerminada(e: EstadoTrivia): boolean {
  return e.fase === "revelada" && e.orden >= TRIVIA_SOLO_PREGUNTAS;
}

export function ligaEnLineaTrivia(e: EstadoTrivia): number {
  return e.correctas * LIGA_PUNTOS.triviaPorCorrecta;
}

export function finDePartida(m: Marcador, dificultad: Dificultad): FinSolo {
  return {
    resultado: m.yo > m.rival ? "gano" : m.yo < m.rival ? "perdio" : "empate",
    multiplicador: NIVELES_SOLO[dificultad].multiplicador,
    puntosTabla: puntosTablaSolo(m.yo, dificultad),
  };
}

export function triviaPublica(e: EstadoTrivia, dificultad: Dificultad, ahora: number): TriviaSoloPublica {
  return {
    dificultad,
    fase: e.fase,
    orden: e.orden,
    total: TRIVIA_SOLO_PREGUNTAS,
    pregunta: e.actual.pregunta,
    opciones: e.actual.opciones,
    restanteMs: e.fase === "pregunta" ? Math.max(0, e.inicio + ROUND_MS - ahora) : 0,
    marcador: e.marcador,
    revelacion:
      e.fase === "revelada" && e.ultima
        ? { correcta: e.actual.correcta, referencia: e.actual.referencia, ...e.ultima }
        : null,
    fin: triviaTerminada(e) ? finDePartida(e.marcador, dificultad) : null,
  };
}
