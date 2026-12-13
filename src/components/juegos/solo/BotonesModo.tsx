import Link from "next/link";

/** Los dos modos de un juego: contra personas o contra la computadora. */
export function BotonesModo({ enLinea, solo }: { enLinea: string; solo: string }) {
  const clase = "min-h-14 px-2 py-2 rounded-xl flex flex-col items-center justify-center text-center";
  return (
    <div className="grid grid-cols-2 gap-2">
      <Link href={enLinea} className={clase} style={{ background: "var(--color-primary)", color: "#000" }}>
        <span className="text-sm font-bold">👥 En línea</span>
        <span className="text-[11px]">Con otras personas</span>
      </Link>
      <Link
        href={solo}
        className={clase}
        style={{
          background: "rgba(212,160,23,0.1)",
          border: "1px solid var(--color-primary)",
          color: "var(--color-primary-light)",
        }}
      >
        <span className="text-sm font-bold">🤖 Solo</span>
        <span className="text-[11px]">Contra la computadora</span>
      </Link>
    </div>
  );
}
