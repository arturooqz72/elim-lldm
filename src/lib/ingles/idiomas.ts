// src/lib/ingles/idiomas.ts
// Idiomas de la Tutora de Idiomas y lo que cambia en cada uno (nombre,
// código de Azure y del navegador). Los textos que la tutora escribe sin
// llamar al modelo viven en saludos.ts y etiquetas.ts, también por idioma.
// Se usa en cliente y servidor (sin dependencias).

export type Idioma = "en" | "fr";

export const IDIOMAS: Idioma[] = ["en", "fr"];

/** Cookie (no httpOnly) con el idioma elegido sin sesión. */
export const COOKIE_IDIOMA = "elim_idioma";

export interface InfoIdioma {
  /** "Inglés" / "Francés" (con mayúscula, para botones y títulos). */
  nombre: string;
  /** "inglés" / "francés" (dentro de una frase). */
  minuscula: string;
  bandera: string;
  /** Azure (reconocimiento y evaluación de pronunciación). */
  locale: string;
  /** Atributo lang y voz del navegador. */
  lang: string;
}

export const INFO_IDIOMA: Record<Idioma, InfoIdioma> = {
  en: { nombre: "Inglés", minuscula: "inglés", bandera: "🇺🇸", locale: "en-US", lang: "en" },
  fr: { nombre: "Francés", minuscula: "francés", bandera: "🇫🇷", locale: "fr-FR", lang: "fr" },
};

export function esIdioma(v: unknown): v is Idioma {
  return typeof v === "string" && (IDIOMAS as string[]).includes(v);
}

/** El idioma pedido si es válido; si no, inglés. */
export function idiomaO(v: unknown, porDefecto: Idioma = "en"): Idioma {
  return esIdioma(v) ? v : porDefecto;
}
