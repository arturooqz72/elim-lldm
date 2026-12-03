"use client";

import { useState } from "react";
import { COOKIE_IDIOMA, IDIOMAS, INFO_IDIOMA, type Idioma } from "@/lib/ingles/idiomas";

const GOLD = "#f5c842";
const UN_ANIO = 60 * 60 * 24 * 365;

interface Props {
  idioma: Idioma;
  /** Con cuenta: guarda el idioma en el perfil antes de recargar. */
  guardar?: (idioma: Idioma) => Promise<unknown>;
}

/**
 * Inglés / Francés. Al cambiar se recarga /ingles: el servidor trae la
 * conversación, el reto y la pronunciación de ese idioma. Sin cuenta, el
 * idioma se recuerda en una cookie; con cuenta, también en su perfil.
 */
export function SelectorIdioma({ idioma, guardar }: Props) {
  const [cambiando, setCambiando] = useState<Idioma | null>(null);

  async function elegir(nuevo: Idioma) {
    if (nuevo === idioma || cambiando) return;
    setCambiando(nuevo);
    document.cookie = `${COOKIE_IDIOMA}=${nuevo}; path=/; max-age=${UN_ANIO}; samesite=lax`;
    try {
      await guardar?.(nuevo);
    } catch {
      // la cookie basta para abrir en ese idioma
    }
    window.location.href = "/ingles";
  }

  return (
    <div
      className="flex items-center gap-2 px-3 min-[400px]:px-5 py-1.5 shrink-0"
      style={{ borderBottom: "1px solid var(--color-border)" }}
      role="group"
      aria-label="Idioma que practicas"
    >
      <span className="text-[11px] uppercase tracking-wider shrink-0" style={{ color: "var(--color-text-muted)" }}>
        Idioma
      </span>
      {IDIOMAS.map((i) => {
        const activo = i === idioma;
        const info = INFO_IDIOMA[i];
        return (
          <button
            key={i}
            type="button"
            onClick={() => void elegir(i)}
            aria-pressed={activo}
            disabled={Boolean(cambiando)}
            className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-150 disabled:opacity-70"
            style={{
              background: activo ? GOLD : "var(--color-surface-elevated)",
              color: activo ? "#000" : "var(--color-text)",
              border: `1px solid ${activo ? GOLD : "var(--color-border)"}`,
            }}
          >
            <span aria-hidden="true">{info.bandera}</span> {cambiando === i ? "Cambiando…" : info.nombre}
          </button>
        );
      })}
    </div>
  );
}
