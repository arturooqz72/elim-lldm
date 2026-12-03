// src/lib/ingles/etiquetas.ts
// Textos en español de la interfaz de Elim English (se usa en cliente y servidor).

import type { InglesModo, InglesNivel, InglesPaqueteId, InglesSituacion, InglesSonido } from "@/types";
import type { Idioma } from "./idiomas";

export const NIVELES: InglesNivel[] = ["principiante", "intermedio", "avanzado"];
export const MODOS: InglesModo[] = ["conversacion", "situaciones", "gramatica", "vocabulario", "pronunciacion"];
export const SITUACIONES: InglesSituacion[] = ["restaurante", "entrevista", "medico", "aeropuerto"];

export const ETIQUETA_NIVEL: Record<InglesNivel, string> = {
  principiante: "Principiante",
  intermedio: "Intermedio",
  avanzado: "Avanzado",
};

export const ETIQUETA_MODO: Record<InglesModo, string> = {
  conversacion: "Conversación libre",
  situaciones: "Situaciones",
  gramatica: "Corrección de gramática",
  vocabulario: "Vocabulario",
  pronunciacion: "Pronunciación",
};

export const ETIQUETA_SONIDO: Record<InglesSonido, string> = {
  th: "th (think, this)",
  v_b: "v y b (very / berry)",
  sh_ch: "sh y ch (ship / chip)",
  r: "r inglesa (red, car)",
  vocales: "vocales cortas y largas (ship / sheep)",
  s_inicial: "s inicial (school, speak)",
  fr_r: "r francesa (rouge, Paris)",
  fr_u: "u y ou (tu / tout)",
  fr_nasal: "vocales nasales (pain, bon, enfant)",
  fr_e: "e, é, è y eu (le, été, père, peu)",
  fr_j: "j y ch (je, chat)",
  fr_enlace: "letras mudas y enlaces (les amis)",
};

export const ETIQUETA_SITUACION: Record<InglesSituacion, string> = {
  restaurante: "Restaurante",
  entrevista: "Entrevista de trabajo",
  medico: "Cita médica",
  aeropuerto: "Aeropuerto",
};

export const ETIQUETA_PAQUETE: Record<InglesPaqueteId, string> = {
  basico: "Paquete básico",
  grande: "Paquete grande",
};

/** Primer mensaje que se muestra (no se guarda ni cuesta) cuando el modo está vacío. */
const BIENVENIDA_EN: Record<InglesModo, string> = {
  conversacion:
    "Hi! I'm your English tutor. ¡Hola! Escríbeme lo que quieras en inglés y platicamos. Si te equivocas, te corrijo y te explico en español. 🎤 También puedo corregir tu pronunciación con tu voz: toca \"Practica tu pronunciación\" arriba del chat.",
  situaciones:
    "Vamos a practicar una situación real. Elige arriba dónde estamos y escríbeme tu primera frase en inglés (o \"start\" para que yo empiece).",
  gramatica:
    "Escríbeme una o varias frases en inglés y te digo qué está bien, qué corregir y por qué.",
  vocabulario:
    "Escríbeme un tema (por ejemplo: \"comida\", \"trabajo\", \"viajes\") y te enseño palabras nuevas con un mini examen al final.",
  pronunciacion: "Lee la frase en voz alta y te digo qué tal la pronunciaste.",
};

const BIENVENIDA_FR: Record<InglesModo, string> = {
  conversacion:
    "Bonjour ! Je suis ta tutrice de français. ¡Hola! Escríbeme lo que quieras en francés y platicamos. Si te equivocas, te corrijo y te explico en español. 🎤 También puedo corregir tu pronunciación con tu voz: toca \"Practica tu pronunciación\" arriba del chat.",
  situaciones:
    "Vamos a practicar una situación real. Elige arriba dónde estamos y escríbeme tu primera frase en francés (o \"start\" para que yo empiece).",
  gramatica:
    "Escríbeme una o varias frases en francés y te digo qué está bien, qué corregir y por qué.",
  vocabulario:
    "Escríbeme un tema (por ejemplo: \"comida\", \"trabajo\", \"viajes\") y te enseño palabras nuevas en francés con un mini examen al final.",
  pronunciacion: "Lee la frase en voz alta y te digo qué tal la pronunciaste.",
};

export const BIENVENIDA: Record<Idioma, Record<InglesModo, string>> = { en: BIENVENIDA_EN, fr: BIENVENIDA_FR };

type ModoChat = Exclude<InglesModo, "pronunciacion">;

/** Botones de inicio del chat vacío: se envían con un toque (cuestan como cualquier mensaje). */
const SUGERENCIAS_EN: Record<ModoChat, string[]> = {
  conversacion: [
    "Hello, how are you?",
    "Quiero practicar para una entrevista de trabajo",
    "¿Cómo se dice 'tengo hambre' en inglés?",
  ],
  situaciones: ["start", "Hello! Can you help me, please?", "¿Qué frases útiles debo saber aquí?"],
  gramatica: [
    "I has two brothers and one sister.",
    "Yesterday I go to the church with my family.",
    "¿Cuándo uso 'do' y cuándo 'does'?",
  ],
  vocabulario: ["Comida", "Trabajo", "Viajes"],
};

const SUGERENCIAS_FR: Record<ModoChat, string[]> = {
  conversacion: [
    "Bonjour, comment ça va ?",
    "Quiero aprender a presentarme en francés",
    "¿Cómo se dice 'tengo hambre' en francés?",
  ],
  situaciones: ["start", "Bonjour ! Vous pouvez m'aider, s'il vous plaît ?", "¿Qué frases útiles debo saber aquí?"],
  gramatica: [
    "Hier je vais à le église avec mon famille.",
    "J'ai deux frère et une sœur.",
    "¿Cuándo uso 'tu' y cuándo 'vous'?",
  ],
  vocabulario: ["Comida", "Familia", "Viajes"],
};

export const SUGERENCIAS: Record<Idioma, Record<ModoChat, string[]>> = { en: SUGERENCIAS_EN, fr: SUGERENCIAS_FR };

export function formatoPrecio(centavos: number, moneda: string): string {
  const codigo = moneda.toUpperCase();
  const monto = new Intl.NumberFormat("es-MX", { style: "currency", currency: codigo, currencyDisplay: "narrowSymbol" })
    .format(centavos / 100);
  return `${monto} ${codigo}`;
}
