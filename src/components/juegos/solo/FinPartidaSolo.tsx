"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import { RotateCcw } from "lucide-react";
import Link from "next/link";
import type { FinSolo, Marcador } from "@/lib/juegos/solo/tipos";
import { MarcadorSolo } from "./MarcadorSolo";

const TEXTO: Record<FinSolo["resultado"], { titulo: string; emoji: string }> = {
  gano: { titulo: "¡Le ganaste a la computadora!", emoji: "🏆" },
  perdio: { titulo: "Esta vez ganó la computadora", emoji: "🤖" },
  empate: { titulo: "¡Empate!", emoji: "🤝" },
};

interface FinPartidaSoloProps {
  fin: FinSolo;
  marcador: Marcador;
  /** A dónde ir para jugar lo mismo contra personas. */
  enLineaHref: string;
  onOtra: () => void;
}

export function FinPartidaSolo({ fin, marcador, enLineaHref, onOtra }: FinPartidaSoloProps) {
  useEffect(() => {
    if (fin.resultado !== "gano") return;
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.5 }, colors: ["#D4A017", "#EDB84A", "#FFFFFF"] });
  }, [fin.resultado]);

  const { titulo, emoji } = TEXTO[fin.resultado];
  const enlace = "flex-1 min-h-11 rounded-xl text-sm font-semibold flex items-center justify-center";
  const estiloEnlace = {
    background: "var(--color-surface-elevated)",
    border: "1px solid var(--color-border)",
    color: "var(--color-text)",
  };

  return (
    <div
      className="rounded-2xl p-6 flex flex-col gap-5 text-center"
      style={{ background: "var(--color-surface)", border: "1px solid var(--color-primary)" }}
    >
      <p className="text-5xl" aria-hidden="true">{emoji}</p>
      <h2 className="text-2xl font-extrabold" style={{ color: "var(--color-text)" }}>{titulo}</h2>
      <MarcadorSolo marcador={marcador} />
      <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
        Sumaste{" "}
        <strong style={{ color: "var(--color-primary)" }}>{fin.puntosTabla.toLocaleString("es-MX")} puntos</strong> a la
        tabla Solo
        {fin.multiplicador > 1 && fin.puntosTabla > 0 && ` (${marcador.yo.toLocaleString("es-MX")} x${fin.multiplicador})`}.
      </p>
      <button
        type="button"
        onClick={onOtra}
        className="w-full min-h-12 rounded-2xl font-bold flex items-center justify-center gap-2"
        style={{ background: "var(--color-primary)", color: "#000" }}
      >
        <RotateCcw size={18} /> Jugar otra
      </button>
      <div className="flex gap-2">
        <Link href={enLineaHref} className={enlace} style={estiloEnlace}>
          👥 Jugar en línea
        </Link>
        <Link href="/juegos" className={enlace} style={estiloEnlace}>
          Más juegos
        </Link>
      </div>
    </div>
  );
}
