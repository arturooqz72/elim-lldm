// src/lib/juegos/solo/trivia.server.ts
import "server-only";
import type { AnswerOption } from "@/types";
import { elegirDelBanco, registrarRespuesta, revolverOpciones, type PreguntaBanco } from "@/lib/trivia/banco.server";
import type { Dificultad } from "./config";
import { crearPartida, guardarJugada, partidaEnCurso, SIN_PARTIDA, yaSalieron, type ErrorSolo } from "./partidas.server";
import {
  finDePartida,
  ligaEnLineaTrivia,
  nuevaTrivia,
  responderTrivia,
  siguienteTrivia,
  triviaPublica,
  triviaTerminada,
  type EstadoTrivia,
  type PreguntaSolo,
} from "./trivia-logica";
import type { TriviaSoloPublica } from "./tipos";

type Respuesta = TriviaSoloPublica | ErrorSolo;

/** Cuando ya vio todo el banco, cuántas de las más recientes no se repiten. */
const RECIENTES = 100;
const SIN_PREGUNTAS: ErrorSolo = { error: "No hay preguntas disponibles en el banco", status: 503 };

function aPregunta(q: PreguntaBanco): PreguntaSolo {
  const o = revolverOpciones(q);
  return {
    id: q.id,
    pregunta: q.question_text,
    opciones: { a: o.opcion_a, b: o.opcion_b, c: o.opcion_c, d: o.opcion_d },
    correcta: o.correcta,
    referencia: q.bible_reference,
    categoria: q.categoria,
  };
}

/**
 * Evita lo que la persona ya vio en línea y en Solo. Si ya no queda nada,
 * repite las menos recientes. NO escribe en trivia_vistas a propósito: en
 * línea, una sala se cierra si sus jugadores ya vieron todo el banco, y el
 * modo Solo lo agotaría en unas 30 partidas.
 */
async function elegirPregunta(
  userId: string,
  nivel: Dificultad,
  enEstaPartida: string[],
  categoriaEvitar: string | null
): Promise<PreguntaSolo | null> {
  const anteriores = await yaSalieron(userId, "trivia");
  const q =
    (await elegirDelBanco([userId], [...enEstaPartida, ...anteriores], nivel, categoriaEvitar)) ??
    (await elegirDelBanco([], [...enEstaPartida, ...anteriores.slice(0, RECIENTES)], nivel, categoriaEvitar)) ??
    (await elegirDelBanco([], enEstaPartida, nivel, categoriaEvitar));
  return q ? aPregunta(q) : null;
}

export async function triviaEnCurso(userId: string): Promise<TriviaSoloPublica | null> {
  const p = await partidaEnCurso<EstadoTrivia>(userId, "trivia");
  return p ? triviaPublica(p.estado, p.dificultad, Date.now()) : null;
}

export async function retomarTrivia(userId: string): Promise<Respuesta> {
  return (await triviaEnCurso(userId)) ?? SIN_PARTIDA;
}

export async function empezarTrivia(userId: string, dificultad: Dificultad): Promise<Respuesta> {
  const pregunta = await elegirPregunta(userId, dificultad, [], null);
  if (!pregunta) return SIN_PREGUNTAS;
  const p = await crearPartida(userId, "trivia", dificultad, nuevaTrivia(pregunta, Date.now()), [pregunta.id]);
  return "error" in p ? p : triviaPublica(p.estado, p.dificultad, Date.now());
}

export async function contestarTrivia(userId: string, orden: number, respuesta: AnswerOption | null): Promise<Respuesta> {
  const p = await partidaEnCurso<EstadoTrivia>(userId, "trivia");
  if (!p) return SIN_PARTIDA;
  // Un toque atrasado de otra pregunta no cuenta para la actual.
  if (p.estado.orden !== orden || p.estado.fase !== "pregunta") return triviaPublica(p.estado, p.dificultad, Date.now());

  const estado = responderTrivia(p.estado, respuesta, p.dificultad, Date.now());
  const fin = triviaTerminada(estado) ? finDePartida(estado.marcador, p.dificultad) : null;
  const error = await guardarJugada(p, estado, { fin, ligaEnLinea: ligaEnLineaTrivia(estado) });
  if (error) return error;
  if (estado.ultima?.mia) await registrarRespuesta(estado.actual.id, estado.ultima.mia === estado.actual.correcta);
  return triviaPublica(estado, p.dificultad, Date.now());
}

export async function siguientePreguntaTrivia(userId: string): Promise<Respuesta> {
  const p = await partidaEnCurso<EstadoTrivia>(userId, "trivia");
  if (!p) return SIN_PARTIDA;
  if (p.estado.fase !== "revelada") return triviaPublica(p.estado, p.dificultad, Date.now());

  const pregunta = await elegirPregunta(userId, p.dificultad, p.preguntas, p.estado.actual.categoria);
  if (!pregunta) return SIN_PREGUNTAS;
  const estado = siguienteTrivia(p.estado, pregunta, Date.now());
  const error = await guardarJugada(p, estado, { preguntas: [...p.preguntas, pregunta.id] });
  return error ?? triviaPublica(estado, p.dificultad, Date.now());
}
