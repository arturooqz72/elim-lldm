// src/lib/juegos/solo/tipos.ts
// Lo que sí puede ver el navegador en una partida Solo.
import type { AnswerOption, RuletaBoardTile } from "@/types";
import type { Dificultad } from "@/lib/juegos/ahorcado-dificultad";

export type Lado = "yo" | "rival";
export type Marcador = Record<Lado, number>;

export interface FinSolo {
  resultado: "gano" | "perdio" | "empate";
  multiplicador: number;
  /** Lo que se sumó a la tabla Solo. */
  puntosTabla: number;
}

export interface TriviaSoloPublica {
  dificultad: Dificultad;
  fase: "pregunta" | "revelada";
  orden: number;
  total: number;
  pregunta: string;
  opciones: Record<AnswerOption, string>;
  /** Milisegundos que quedan para responder (solo en fase "pregunta"). */
  restanteMs: number;
  marcador: Marcador;
  /** Solo en fase "revelada". */
  revelacion: {
    correcta: AnswerOption;
    mia: AnswerOption | null;
    misPuntos: number;
    rivalAcerto: boolean;
    rivalPuntos: number;
    referencia: string | null;
  } | null;
  /** Solo cuando ya se reveló la última pregunta. */
  fin: FinSolo | null;
}

/** Lo que pasó en una jugada de la Ruleta, para animarla. */
export interface JugadaRuleta {
  quien: Lado;
  /** Casilla donde cayó la ruleta, si giró. */
  segmento: number | null;
  mensaje: string;
  bien: boolean;
}

export interface RuletaSoloPublica {
  dificultad: Dificultad;
  fase: "jugando" | "ronda_fin";
  ronda: number;
  rondas: number;
  categoria: string;
  tablero: RuletaBoardTile[];
  letras: string[];
  turno: Lado;
  giroUsado: boolean;
  puedeConsonante: boolean;
  marcador: Marcador;
  /** Solo en fase "ronda_fin". */
  frase: string | null;
  ganadorRonda: Lado | null;
  fin: FinSolo | null;
}
