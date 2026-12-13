import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { BotonReglas } from "@/components/juegos/BotonReglas";
import { AvisosJuego, type PerfilAvisos } from "@/components/juegos/liga/AvisosJuego";
import { TablaPosiciones } from "@/components/juegos/TablaPosiciones";
import type { JuegoSolo } from "@/lib/juegos/solo/config";
import type { FilaPosicion } from "@/types";
import { ReglasSolo } from "./ReglasSolo";

interface PaginaSoloProps {
  juego: JuegoSolo;
  titulo: string;
  perfil: PerfilAvisos & { id: string };
  filas: FilaPosicion[];
  children: React.ReactNode;
}

/** Marco común de /juegos/solo/trivia y /juegos/solo/ruleta. */
export function PaginaSolo({ juego, titulo, perfil, filas, children }: PaginaSoloProps) {
  return (
    <div style={{ background: "var(--color-bg)", minHeight: "100vh" }}>
      <AvisosJuego perfil={perfil} />
      <div className="w-full max-w-[480px] mx-auto px-4 py-5 flex flex-col gap-5">
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 min-w-0">
            <Link href="/juegos" aria-label="Volver a Juegos" className="w-11 h-11 -ml-3 flex items-center justify-center shrink-0">
              <ChevronLeft size={22} style={{ color: "var(--color-text-muted)" }} />
            </Link>
            <div className="min-w-0">
              <h1 className="text-lg font-bold truncate" style={{ color: "var(--color-primary)" }}>
                {titulo}
              </h1>
              <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                Solo, contra la computadora 🤖
              </p>
            </div>
          </div>
          <BotonReglas juego={`${titulo} (Solo)`}>
            <ReglasSolo juego={juego} />
          </BotonReglas>
        </header>
        {children}
        <TablaPosiciones titulo={`Tabla Solo: ${titulo}`} filas={filas} currentUserId={perfil.id} />
      </div>
    </div>
  );
}
