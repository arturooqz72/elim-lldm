"use client";

import { useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { descripcionNivel, NIVELES_ORDEN, NIVELES_SOLO, type Dificultad, type JuegoSolo } from "@/lib/juegos/solo/config";

interface ElegirNivelProps {
  juego: JuegoSolo;
  cargando: boolean;
  onEmpezar: (d: Dificultad) => void;
  /** Si hay una partida a medias, para seguirla. */
  onContinuar?: () => void;
}

export function ElegirNivel({ juego, cargando, onEmpezar, onContinuar }: ElegirNivelProps) {
  const [elegida, setElegida] = useState<Dificultad>("normal");
  const secundario = Boolean(onContinuar) || cargando;

  return (
    <div
      className="rounded-2xl p-5 flex flex-col gap-5"
      style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
    >
      {onContinuar && (
        <div className="flex flex-col gap-2 text-center pb-5" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <p className="text-sm" style={{ color: "var(--color-text)" }}>
            Tienes una partida a medias.
          </p>
          <button
            type="button"
            onClick={onContinuar}
            disabled={cargando}
            className="w-full min-h-11 rounded-xl font-bold"
            style={{ background: "var(--color-primary)", color: "#000" }}
          >
            Continuar mi partida
          </button>
          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            Si empiezas otra, la que dejaste no suma puntos.
          </p>
        </div>
      )}

      <h2 className="text-xl font-bold text-center" style={{ color: "var(--color-text)" }}>
        Elige la dificultad
      </h2>

      <div className="flex flex-col gap-3" role="radiogroup" aria-label="Dificultad">
        {NIVELES_ORDEN.map((d) => {
          const activa = d === elegida;
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={activa}
              onClick={() => setElegida(d)}
              className="rounded-xl p-4 text-left flex flex-col gap-1 transition-colors"
              style={{
                background: activa ? "rgba(212,160,23,0.12)" : "var(--color-surface-elevated)",
                border: `1px solid ${activa ? "var(--color-primary)" : "var(--color-border)"}`,
              }}
            >
              <span className="font-bold" style={{ color: activa ? "var(--color-primary-light)" : "var(--color-text)" }}>
                {NIVELES_SOLO[d].nombre}
              </span>
              <span className="text-xs leading-snug" style={{ color: "var(--color-text-muted)" }}>
                {descripcionNivel(juego, d)}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onEmpezar(elegida)}
        disabled={cargando}
        className="w-full flex items-center justify-center gap-2 px-5 min-h-12 rounded-2xl font-bold"
        style={{
          background: secundario ? "var(--color-surface-elevated)" : "var(--color-primary)",
          border: `1px solid ${secundario ? "var(--color-border)" : "var(--color-primary)"}`,
          color: secundario ? "var(--color-text)" : "#000",
        }}
      >
        {cargando ? (
          <Loader2 size={18} className="animate-spin" />
        ) : (
          <>
            {onContinuar ? "Empezar otra" : "Empezar"} <ArrowRight size={18} />
          </>
        )}
      </button>
    </div>
  );
}
