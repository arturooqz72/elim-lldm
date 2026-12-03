"use client";

import { useCallback, useEffect, useState } from "react";
import { INFO_IDIOMA, type Idioma } from "@/lib/ingles/idiomas";

// La tutora es mujer (así sale en los anuncios de radio): se busca una voz
// femenina por su nombre, porque el navegador no dice si es de hombre o de
// mujer. En Windows la primera en inglés suele ser "Microsoft David" y en
// francés "Microsoft Paul". Nombres en francés: Denise, Hortense, Julie,
// Amélie, Audrey, Aurélie, Marie (mujer); Paul, Henri, Thomas (hombre).
const FEMENINA =
  /female|samantha|aria|jenny|zira|ava\b|allison|susan|victoria|karen|moira|tessa|fiona|serena|michelle|emma|libby|sonia|natasha|salli|joanna|kendra|kimberly|ivy|denise|hortense|julie|am[ée]lie|audrey|aur[ée]lie|marie|c[ée]line|l[ée]a\b|google us english|google uk english female|google fran[çc]ais|x-sfg|x-iob|x-iog|x-tpc|x-tpf|x-frc|x-frf/i;
const MASCULINA =
  /\bmale|david|mark|guy|alex\b|daniel|fred|tom\b|aaron|arthur|christopher|eric|roger|ryan|steffan|matthew|joey|justin|paul\b|henri|thomas|claude|google uk english male|x-iom|x-tpd|x-frd/i;

/** Voz del teléfono o la computadora en ese idioma: de mujer y del país principal (EE. UU., Francia) si hay. */
function vozDelIdioma(idioma: Idioma): SpeechSynthesisVoice | undefined {
  const voces = window.speechSynthesis.getVoices();
  const { locale, lang } = INFO_IDIOMA[idioma];
  const esUS = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-") === locale;
  const esIngles = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").startsWith(lang);
  const esMujer = (v: SpeechSynthesisVoice) => FEMENINA.test(v.name);
  const noEsHombre = (v: SpeechSynthesisVoice) => FEMENINA.test(v.name) || !MASCULINA.test(v.name);
  return (
    voces.find((v) => esUS(v) && esMujer(v)) ??
    voces.find((v) => esIngles(v) && esMujer(v)) ??
    voces.find((v) => esUS(v) && noEsHombre(v)) ??
    voces.find((v) => esIngles(v) && noEsHombre(v)) ??
    voces.find(esUS) ??
    voces.find(esIngles)
  );
}

/** Lee un texto en el idioma que se practica con la voz del navegador (gratis, sin servidor). */
export function escuchar(texto: string, idioma: Idioma = "en", alTerminar?: () => void): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const voz = new SpeechSynthesisUtterance(texto);
  voz.lang = INFO_IDIOMA[idioma].locale;
  voz.rate = 0.85;
  const elegida = vozDelIdioma(idioma);
  if (elegida) voz.voice = elegida;
  if (alTerminar) {
    voz.onend = alTerminar;
    voz.onerror = alTerminar;
  }
  window.speechSynthesis.speak(voz);
  return true;
}

/**
 * "🔊 Escuchar" de las tarjetas: dice si el navegador puede leer en voz alta
 * y si está leyendo en este momento (para mostrar el botón activo).
 */
export function useEscuchar(idioma: Idioma = "en") {
  const [disponible, setDisponible] = useState(true);
  const [hablando, setHablando] = useState(false);

  useEffect(() => {
    setDisponible(typeof window !== "undefined" && "speechSynthesis" in window);
    // En Chrome las voces llegan después de cargar la página.
    if ("speechSynthesis" in window) window.speechSynthesis.getVoices();
  }, []);

  const leer = useCallback((texto: string) => {
    setHablando(true);
    if (!escuchar(texto, idioma, () => setHablando(false))) setHablando(false);
  }, [idioma]);

  return { disponible, hablando, leer };
}
