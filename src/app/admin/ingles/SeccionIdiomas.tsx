import { INFO_IDIOMA } from "@/lib/ingles/idiomas";
import type { UsoIdioma } from "@/lib/ingles/estadisticas-idioma.server";

const borde = { background: "var(--color-surface)", border: "1px solid var(--color-border)" };

/** Cuánto se usa cada idioma de la Tutora de Idiomas en el rango elegido. */
export function SeccionIdiomas({ uso }: { uso: UsoIdioma[] }) {
  return (
    <>
      <h2 className="text-sm font-semibold mb-3" style={{ color: "var(--color-text)" }}>
        Por idioma
      </h2>
      <div className="grid grid-cols-2 gap-4 mb-8">
        {uso.map((u) => (
          <div key={u.idioma} className="rounded-2xl p-4" style={borde}>
            <p className="text-2xl font-bold" style={{ color: "var(--color-text)" }}>
              {INFO_IDIOMA[u.idioma].bandera} {u.mensajes.toLocaleString("es-MX")}
            </p>
            <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
              Mensajes en {INFO_IDIOMA[u.idioma].minuscula} (con cuenta)
            </p>
            <p className="text-[10px] mt-1" style={{ color: "var(--color-text-muted)" }}>
              {u.personas} personas · {u.intentosVoz} intentos de voz · {u.mensajesPrueba} mensajes de prueba sin cuenta
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
