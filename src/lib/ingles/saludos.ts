// src/lib/ingles/saludos.ts
// Saludo con el que la tutora abre el chat y lo que contesta a los botones
// de respuesta rápida. Todo ya escrito: no llama al modelo ni gasta mensajes.
// Se usa en cliente y servidor (sin dependencias).

import type { Idioma } from "./idiomas";

/** Para quien todavía no ha practicado (con o sin cuenta). Se elige uno al azar. */
const SALUDOS_NUEVOS_EN = [
  "¡Hola! 👋 Soy tu tutora de inglés. Empecemos fácil: ¿cómo te llamas? Responde: **My name is…**",
  "¡Hola! 😊 I'm your English teacher. Vamos poco a poco: ¿de dónde eres? Responde: **I'm from…**",
  "¡Qué gusto tenerte aquí! 👋 Practiquemos juntos. Primera pregunta fácil: ¿cómo estás hoy? Responde: **I'm fine, thank you!**",
  "Hi there! 👋 Soy tu tutora. No te preocupes por los errores, yo te ayudo. ¿Cuántos años tienes? Responde: **I'm … years old.**",
  "¡Hola! 🙌 Aquí practicas sin pena. Para empezar: ¿qué te gusta comer? Responde: **I like…**",
  "Welcome! 👋 Soy tu tutora de inglés. Algo sencillo: ¿en qué trabajas? Responde: **I work as…** (o **I'm a student**)",
  "¡Hola! ☀️ Let's practice. Cuéntame algo fácil: ¿tienes hermanos? Responde: **I have … brothers / sisters.**",
];

const SALUDOS_NUEVOS_FR = [
  "¡Hola! 👋 Soy tu tutora de francés. Empecemos fácil: ¿cómo te llamas? Responde: **Je m'appelle…**",
  "Bonjour ! 😊 Vamos poco a poco: ¿de dónde eres? Responde: **Je viens de…**",
  "¡Qué gusto tenerte aquí! 👋 Practiquemos francés juntos. Primera pregunta fácil: ¿cómo estás hoy? Responde: **Ça va bien, merci !**",
  "Salut ! 👋 Soy tu tutora. No te preocupes por los errores, yo te ayudo. ¿Cuántos años tienes? Responde: **J'ai … ans.**",
  "¡Hola! 🙌 Aquí practicas sin pena. Para empezar: ¿qué te gusta comer? Responde: **J'aime…**",
  "Bienvenue ! 👋 Soy tu tutora de francés. Algo sencillo: ¿en qué trabajas? Responde: **Je travaille comme…** (o **Je suis étudiant / étudiante**)",
];

export const SALUDOS_NUEVOS: Record<Idioma, string[]> = { en: SALUDOS_NUEVOS_EN, fr: SALUDOS_NUEVOS_FR };

/** Lo que contesta la tutora al tocar "💬 Platicar". */
const RESPUESTAS_PLATICAR_EN = [
  "Great! 💬 Let's talk. ¿Qué hiciste hoy? Puedes empezar con: **Today I…** (si no sabes una palabra, escríbela en español).",
  "Perfect! 💬 Cuéntame de tu familia. Empieza con: **My family is…**",
  "Awesome! 💬 ¿Cuál es tu comida favorita? Responde: **My favorite food is…**",
  "Let's go! 💬 ¿Qué te gusta hacer el fin de semana? Responde: **On weekends I like to…**",
];

const RESPUESTAS_PLATICAR_FR = [
  "Super ! 💬 On parle. ¿Qué hiciste hoy? Puedes empezar con: **Aujourd'hui, j'ai…** (si no sabes una palabra, escríbela en español).",
  "Parfait ! 💬 Cuéntame de tu familia. Empieza con: **Ma famille est…**",
  "Génial ! 💬 ¿Cuál es tu comida favorita? Responde: **Mon plat préféré, c'est…**",
  "Allons-y ! 💬 ¿Qué te gusta hacer el fin de semana? Responde: **Le week-end, j'aime…**",
];

export const RESPUESTAS_PLATICAR: Record<Idioma, string[]> = { en: RESPUESTAS_PLATICAR_EN, fr: RESPUESTAS_PLATICAR_FR };

/** Lo que contesta al tocar "Soy principiante" (además de poner el nivel). */
const RESPUESTAS_PRINCIPIANTE_EN = [
  "¡Perfecto, vamos despacio! 🌱 Ya puse tu nivel en Principiante. Repite conmigo y escríbelo: **Hello, my name is…** Yo te corrijo con calma y te explico en español.",
  "¡Muy bien! 🌱 Ya estás en nivel Principiante. Empecemos con un saludo: escribe **Good morning!** o **Good afternoon!** y seguimos.",
];

const RESPUESTAS_PRINCIPIANTE_FR = [
  "¡Perfecto, vamos despacio! 🌱 Ya puse tu nivel en Principiante. Repite conmigo y escríbelo: **Bonjour, je m'appelle…** Yo te corrijo con calma y te explico en español.",
  "¡Muy bien! 🌱 Ya estás en nivel Principiante. Empecemos con un saludo: escribe **Bonjour !** o **Bonsoir !** y seguimos.",
];

export const RESPUESTAS_PRINCIPIANTE: Record<Idioma, string[]> = {
  en: RESPUESTAS_PRINCIPIANTE_EN,
  fr: RESPUESTAS_PRINCIPIANTE_FR,
};

export function alAzar<T>(lista: T[]): T {
  return lista[Math.floor(Math.random() * lista.length)];
}

/** Para quien ya practicó antes. Con cuenta se menciona la racha y el reto pendiente. */
export function saludoDeRegreso(opciones: { racha: number; retoPendiente: string | null }): string {
  const { racha, retoPendiente } = opciones;
  const inicio =
    racha > 0
      ? `¡Qué bueno verte otra vez! 🔥 Llevas ${racha} ${racha === 1 ? "día" : "días"} de racha.`
      : "¡Qué bueno verte otra vez! 👋";
  const reto = retoPendiente ? ` Hoy te espera el reto: **${retoPendiente}**.` : "";
  return `${inicio}${reto} ¿Practicamos?`;
}

/** Botones de respuesta rápida (se guarda cuál tocaron, para las estadísticas). */
export type BotonRapido = "pronunciacion" | "platicar" | "reto" | "principiante";

/** Texto del botón; sin idioma (estadísticas), "Platicar" sin decir en qué idioma. */
export function etiquetaBoton(boton: BotonRapido, idioma?: Idioma): string {
  if (boton === "platicar") {
    return idioma === "fr" ? "💬 Platicar en francés" : idioma === "en" ? "💬 Platicar en inglés" : "💬 Platicar";
  }
  return ETIQUETA_BOTON[boton];
}

const ETIQUETA_BOTON: Record<Exclude<BotonRapido, "platicar">, string> = {
  pronunciacion: "🎤 Practicar pronunciación",
  reto: "📖 Reto del día",
  principiante: "🌱 Soy principiante",
};
