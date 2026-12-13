// src/lib/juegos/solo/ruleta-logica.ts
// Ruleta contra la computadora: lógica sin base de datos. Mismas casillas,
// costo de vocal y premio por resolver que en línea, pero sin reloj. `azar`
// se recibe como parámetro para poder probarla.
import "server-only";
import { LIGA_PUNTOS } from "@/lib/liga/config";
import { ALPHABET, RESOLVE_BONUS, VOWELS, VOWEL_COST, WHEEL_SEGMENTS } from "@/lib/ruleta/wheel";
import { allLettersInPhrase, buildBoardShape, countLetterInPhrase, isPhraseSolved, mismaFrase } from "@/lib/ruleta/game.server";
import { NIVELES_SOLO, NOMBRE_RIVAL, RULETA_SOLO_RONDAS, type Dificultad } from "./config";
import { finDePartida } from "./trivia-logica";
import type { JugadaRuleta, Lado, Marcador, RuletaSoloPublica } from "./tipos";

type Azar = () => number;

export interface FraseSolo {
  categoria: string;
  frase: string;
}

export interface EstadoRuleta extends FraseSolo {
  fase: "jugando" | "ronda_fin";
  ronda: number;
  letras: string[];
  turno: Lado;
  giroUsado: boolean;
  puedeConsonante: boolean;
  valor: number;
  marcador: Marcador;
  ganadorRonda: Lado | null;
  /** Puntos de Liga que daría esta partida en línea. */
  ligaEnLinea: number;
}

export type Resultado = { estado: EstadoRuleta; jugada: JugadaRuleta } | { error: string };

// Letras de la más a la menos común en español.
const CONSONANTES = ["S", "R", "N", "L", "D", "T", "C", "M", "P", "B", "G", "V", "Y", "Q", "H", "F", "Z", "J", "Ñ", "X", "K", "W"];
const VOCALES = ["E", "A", "O", "I", "U"];
const AZAR_COMPRAR_VOCAL = 0.4;

const otro = (l: Lado): Lado => (l === "yo" ? "rival" : "yo");
const TURNO_NUEVO = { giroUsado: false, puedeConsonante: false, valor: 0 } as const;

function pasarTurno(e: EstadoRuleta): EstadoRuleta {
  return { ...e, ...TURNO_NUEVO, turno: otro(e.turno) };
}

function sumar(m: Marcador, quien: Lado, puntos: number): Marcador {
  return { ...m, [quien]: m[quien] + puntos };
}

export function nuevaRuleta(f: FraseSolo): EstadoRuleta {
  return {
    ...f,
    ...TURNO_NUEVO,
    fase: "jugando",
    ronda: 1,
    letras: [],
    turno: "yo",
    marcador: { yo: 0, rival: 0 },
    ganadorRonda: null,
    ligaEnLinea: 0,
  };
}

/** Las rondas se empiezan por turno: tú la 1 y la 3, la computadora la 2. */
export function siguienteRonda(e: EstadoRuleta, f: FraseSolo): EstadoRuleta {
  const ronda = e.ronda + 1;
  return {
    ...e,
    ...f,
    ...TURNO_NUEVO,
    fase: "jugando",
    ronda,
    letras: [],
    turno: ronda % 2 === 1 ? "yo" : "rival",
    ganadorRonda: null,
  };
}

const faltanConsonantes = (e: EstadoRuleta) => CONSONANTES.some((l) => !e.letras.includes(l));

export function girar(e: EstadoRuleta, quien: Lado, azar: Azar = Math.random): Resultado {
  if (e.fase !== "jugando" || e.turno !== quien) return { error: "No es tu turno" };
  if (e.giroUsado) return { error: "Ya giraste: elige una consonante" };
  if (!faltanConsonantes(e)) return { error: "Ya salieron todas las consonantes: resuelve la frase" };

  const segmento = Math.floor(azar() * WHEEL_SEGMENTS.length);
  const casilla = WHEEL_SEGMENTS[segmento];
  if (casilla.type === "puntos") {
    return {
      estado: { ...e, giroUsado: true, puedeConsonante: true, valor: casilla.value },
      jugada: { quien, segmento, bien: true, mensaje: `Elige una consonante (${casilla.value} pts c/u).` },
    };
  }
  const quiebra = casilla.type === "bancarrota";
  const estado = pasarTurno(quiebra ? { ...e, marcador: { ...e.marcador, [quien]: 0 } } : e);
  return {
    estado,
    jugada: { quien, segmento, bien: false, mensaje: quiebra ? "¡BANCARROTA! Pierde todos sus puntos." : "¡Pierde turno!" },
  };
}

export function elegirLetra(e: EstadoRuleta, quien: Lado, letraCruda: string): Resultado {
  if (e.fase !== "jugando" || e.turno !== quien) return { error: "No es tu turno" };
  const letra = letraCruda.toUpperCase();
  if (!ALPHABET.includes(letra)) return { error: "Letra inválida" };
  if (e.letras.includes(letra)) return { error: "Ya salió esa letra" };
  const esVocal = VOWELS.includes(letra);
  if (esVocal && e.marcador[quien] < VOWEL_COST) return { error: "No tienes suficientes puntos para una vocal" };
  if (!esVocal && !e.puedeConsonante) return { error: "Primero gira la ruleta" };

  const veces = countLetterInPhrase(e.frase, letra);
  const conLetra: EstadoRuleta = { ...e, letras: [...e.letras, letra] };
  if (veces === 0) {
    return {
      estado: pasarTurno(conLetra),
      jugada: { quien, segmento: null, bien: false, mensaje: `La letra ${letra} no está en la frase.` },
    };
  }

  // Como en línea: la vocal solo se cobra si está, y no gasta el giro.
  const puntos = esVocal ? -VOWEL_COST : veces * e.valor;
  let estado: EstadoRuleta = {
    ...conLetra,
    ...(esVocal ? {} : TURNO_NUEVO),
    marcador: sumar(e.marcador, quien, puntos),
    ligaEnLinea: e.ligaEnLinea + (quien === "yo" ? LIGA_PUNTOS.ruletaPorLetra : 0),
  };
  if (isPhraseSolved(e.frase, estado.letras)) {
    estado = { ...estado, ...TURNO_NUEVO, fase: "ronda_fin", ganadorRonda: quien };
  }
  const aparece = `La letra ${letra} aparece ${veces} ${veces === 1 ? "vez" : "veces"}.`;
  return {
    estado,
    jugada: { quien, segmento: null, bien: true, mensaje: esVocal ? aparece : `${aparece} +${puntos} puntos.` },
  };
}

export function resolver(e: EstadoRuleta, quien: Lado, respuesta: string): Resultado {
  if (e.fase !== "jugando" || e.turno !== quien) return { error: "No es tu turno" };
  if (!mismaFrase(respuesta, e.frase)) {
    return {
      estado: pasarTurno(e),
      jugada: { quien, segmento: null, bien: false, mensaje: "Respuesta incorrecta." },
    };
  }
  return {
    estado: {
      ...e,
      ...TURNO_NUEVO,
      fase: "ronda_fin",
      letras: allLettersInPhrase(e.frase),
      marcador: sumar(e.marcador, quien, RESOLVE_BONUS),
      ganadorRonda: quien,
      ligaEnLinea: e.ligaEnLinea + (quien === "yo" ? LIGA_PUNTOS.ruletaPorResolver : 0),
    },
    jugada: { quien, segmento: null, bien: true, mensaje: `¡Resolvió la frase! +${RESOLVE_BONUS} puntos.` },
  };
}

/** Parte de las letras del tablero que ya se ven (0 a 1). */
export function parteVisible(e: EstadoRuleta): number {
  const fichas = buildBoardShape(e.frase, e.letras).filter((t) => t.type === "letter");
  return fichas.filter((t) => t.char !== null).length / fichas.length;
}

function escoger(orden: string[], usadas: string[], buena: number, azar: Azar): string | null {
  const libres = orden.filter((l) => !usadas.includes(l));
  if (libres.length === 0) return null;
  return azar() < buena ? libres[0] : libres[Math.floor(azar() * libres.length)];
}

/**
 * Una jugada de la computadora: resolver, comprar una vocal, o girar y pedir
 * consonante. Escoge letras por lo comunes que son, sin mirar la frase; solo
 * la resuelve cuando ya se ve lo suficiente para su nivel.
 */
export function jugarRival(e: EstadoRuleta, dificultad: Dificultad, azar: Azar = Math.random): Resultado {
  if (e.fase !== "jugando" || e.turno !== "rival") return { error: "No es el turno de la computadora" };
  const nivel = NIVELES_SOLO[dificultad];
  const decir = (r: Resultado, prefijo: string, segmento: number | null = null): Resultado =>
    "error" in r ? r : { ...r, jugada: { ...r.jugada, segmento: r.jugada.segmento ?? segmento, mensaje: `${prefijo}${r.jugada.mensaje}` } };

  if (parteVisible(e) >= nivel.ruletaResuelve || !faltanConsonantes(e)) {
    return decir(resolver(e, "rival", e.frase), `${NOMBRE_RIVAL}: `);
  }

  const vocal = escoger(VOCALES, e.letras, nivel.ruletaBuenaLetra, azar);
  if (vocal && e.marcador.rival >= VOWEL_COST && azar() < AZAR_COMPRAR_VOCAL) {
    return decir(elegirLetra(e, "rival", vocal), `${NOMBRE_RIVAL} compra una vocal. `);
  }

  const giro = girar(e, "rival", azar);
  if ("error" in giro || !giro.estado.puedeConsonante) return decir(giro, `${NOMBRE_RIVAL}: `);
  const consonante = escoger(CONSONANTES, e.letras, nivel.ruletaBuenaLetra, azar) as string;
  return decir(elegirLetra(giro.estado, "rival", consonante), `${NOMBRE_RIVAL} pide la ${consonante}. `, giro.jugada.segmento);
}

export function ruletaTerminada(e: EstadoRuleta): boolean {
  return e.fase === "ronda_fin" && e.ronda >= RULETA_SOLO_RONDAS;
}

export function ruletaPublica(e: EstadoRuleta, dificultad: Dificultad): RuletaSoloPublica {
  const cerrada = e.fase === "ronda_fin";
  return {
    dificultad,
    fase: e.fase,
    ronda: e.ronda,
    rondas: RULETA_SOLO_RONDAS,
    categoria: e.categoria,
    tablero: buildBoardShape(e.frase, e.letras),
    letras: e.letras,
    turno: e.turno,
    giroUsado: e.giroUsado,
    puedeConsonante: e.puedeConsonante,
    marcador: e.marcador,
    frase: cerrada ? e.frase : null,
    ganadorRonda: e.ganadorRonda,
    fin: ruletaTerminada(e) ? finDePartida(e.marcador, dificultad) : null,
  };
}
