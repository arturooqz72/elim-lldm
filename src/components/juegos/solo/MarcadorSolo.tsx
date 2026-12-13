import { NOMBRE_RIVAL } from "@/lib/juegos/solo/config";
import type { Lado, Marcador } from "@/lib/juegos/solo/tipos";

const LADOS: Array<[Lado, string]> = [
  ["yo", "Tú"],
  ["rival", NOMBRE_RIVAL],
];

/** Tú contra la computadora. `turno` resalta a quien le toca (Ruleta). */
export function MarcadorSolo({ marcador, turno }: { marcador: Marcador; turno?: Lado | null }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {LADOS.map(([lado, nombre]) => {
        const activo = turno === lado;
        return (
          <div
            key={lado}
            className="rounded-xl p-2 text-center transition-all"
            style={{
              background: "var(--color-surface)",
              border: `2px solid ${activo ? "var(--color-primary)" : "var(--color-border)"}`,
              boxShadow: activo ? "0 0 16px rgba(212,160,23,.35)" : "none",
            }}
          >
            <div className="text-xs truncate" style={{ color: "var(--color-text-muted)" }}>
              {nombre}
            </div>
            <div className="text-lg font-bold" style={{ color: "var(--color-primary)" }}>
              {marcador[lado].toLocaleString("es-MX")}
            </div>
          </div>
        );
      })}
    </div>
  );
}
