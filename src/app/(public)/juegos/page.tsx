import { CalendarCheck, Gamepad2, Puzzle, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getEstadoPuertaArenaAbierta } from "@/lib/arena-publica/estado-puerta.server";
import { PuertaArenaAbierta } from "@/components/juegos/PuertaArenaAbierta";
import { getEstadoPuertaRuleta } from "@/lib/ruleta/estado-puerta.server";
import { PuertaRuleta } from "@/components/juegos/PuertaRuleta";
import { getTablaPosiciones } from "@/lib/juegos/tabla-posiciones.server";
import { getRankingIndividual } from "@/lib/juegos/ranking-individual.server";
import { CLAVE_RANKING } from "@/lib/juegos/ahorcado-dificultad";
import { getTablaSolo } from "@/lib/juegos/solo/tabla.server";
import { TablaPosiciones } from "@/components/juegos/TablaPosiciones";
import { JuegosPresence } from "@/components/juegos/JuegosPresence";
import { getProfile, createClient } from "@/lib/supabase/server";
import { getTablaLiga } from "@/lib/liga/consultas.server";
import { TarjetaLigaHub } from "@/components/juegos/liga/TarjetaLigaHub";
import { getResumenHub } from "@/lib/palabra/servidor";
import { BotonReglas } from "@/components/juegos/BotonReglas";
import { ReglasAhorcado } from "@/components/juegos/ReglasJuegos";
import { PalabraAyuda } from "@/components/juegos/palabra/PalabraAyuda";
import { AvisosJuego, type PerfilAvisos } from "@/components/juegos/liga/AvisosJuego";

export const metadata: Metadata = {
  title: "Juegos bíblicos — Elim LLDM",
  description: "Juega en línea con otras personas o solo contra la computadora.",
};

async function getGameKeysConNotificacion(userId: string | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const supabase = await createClient();
  const { data } = await supabase.from("game_notify_subscriptions").select("game_key").eq("user_id", userId);
  return new Set((data ?? []).map((r) => (r as { game_key: string }).game_key));
}

export default async function JuegosHubPage() {
  // El perfil va primero porque la consulta de campanas activas necesita
  // su id — el resto sigue en paralelo detrás.
  const profile = await getProfile();

  const [
    estadoArenaAbierta,
    estadoRuleta,
    posicionesArena,
    posicionesRuleta,
    posicionesAhorcado,
    notificacionesActivas,
    resumenPalabra,
    tablaLiga,
    soloTrivia,
    soloRuleta,
  ] = await Promise.all([
    getEstadoPuertaArenaAbierta(),
    getEstadoPuertaRuleta(),
    getTablaPosiciones("arena_abierta"),
    getTablaPosiciones("ruleta"),
    getRankingIndividual(CLAVE_RANKING.normal),
    getGameKeysConNotificacion(profile?.id ?? null),
    getResumenHub(profile?.id ?? null),
    getTablaLiga(profile?.id ?? null),
    getTablaSolo("trivia"),
    getTablaSolo("ruleta"),
  ]);


  return (
    <>
      <AvisosJuego perfil={profile as PerfilAvisos | null} preguntarIglesia={false} />
      <div style={{ background: "var(--color-bg)", minHeight: "100vh" }}>
        <div
          className="py-12 px-4"
          style={{
            background: "linear-gradient(to bottom, rgba(212,160,23,0.05) 0%, transparent 100%)",
            borderBottom: "1px solid var(--color-border)",
          }}
        >
          <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center"
              style={{ background: "rgba(212,160,23,0.1)", border: "1px solid rgba(212,160,23,0.3)" }}
            >
              <Gamepad2 size={32} style={{ color: "var(--color-primary)" }} />
            </div>
            <div>
              <h1 className="text-4xl font-bold mb-2" style={{ color: "var(--color-text)" }}>
                Juegos bíblicos
              </h1>
              <p style={{ color: "var(--color-text-muted)" }}>Juega con otras personas o solo contra la computadora</p>
              <Link href="/reglas" className="inline-block mt-2 text-xs underline" style={{ color: "var(--color-primary)" }}>
                Reglas de los juegos · todos son bienvenidos
              </Link>
            </div>
          </div>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-10 flex flex-col gap-8">
          <JuegosPresence currentUser={profile ? { id: profile.id, nombre: profile.display_name } : null} />
          <TarjetaLigaHub mia={tablaLiga.mia} lider={tablaLiga.top[0] ?? null} />

          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
              Reto diario
            </p>

            <div
              className="relative flex flex-col gap-3 p-6 rounded-2xl"
              style={{
                background: "linear-gradient(135deg, rgba(212,160,23,0.12) 0%, var(--color-surface) 60%)",
                border: "1px solid rgba(212,160,23,0.45)",
                boxShadow: "0 0 24px rgba(212,160,23,0.08)",
              }}
            >
              <span
                className="absolute -top-2.5 left-5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                style={{ background: "var(--color-primary)", color: "#000" }}
              >
                Reto diario
              </span>
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ background: "rgba(212,160,23,0.1)", border: "1px solid rgba(212,160,23,0.3)" }}
                >
                  <CalendarCheck size={20} style={{ color: "var(--color-primary)" }} />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold" style={{ color: "var(--color-text)" }}>
                    <Link href="/juegos/palabra" className="after:absolute after:inset-0 after:rounded-2xl">
                      Palabra del Día
                    </Link>
                  </h2>
                  <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                    {resumenPalabra?.jugoHoy
                      ? `${resumenPalabra.resuelta ? "✅ Ya la resolviste" : "Ya jugaste"} hoy · 🔥 Racha: ${resumenPalabra.racha} — vuelve mañana`
                      : resumenPalabra && resumenPalabra.racha > 0
                        ? `🔥 Racha de ${resumenPalabra.racha} — ¡no la pierdas, juega la de hoy!`
                        : "Adivina la palabra bíblica en 6 intentos — una nueva cada día"}
                  </p>
                </div>
                <BotonReglas juego="Palabra del Día">
                  <PalabraAyuda />
                </BotonReglas>
                <ChevronRight size={18} style={{ color: "var(--color-primary)" }} />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
              En línea o solo
            </p>

            <div className="flex flex-col gap-3">
              <PuertaArenaAbierta
                disponible={estadoArenaAbierta.disponible}
                jugandoAhora={estadoArenaAbierta.jugandoAhora}
                esperando={estadoArenaAbierta.esperando}
                notificacionesActivas={notificacionesActivas.has("arena_abierta")}
              />
              <TablaPosiciones
                titulo="En línea — Trivia"
                filas={posicionesArena}
                currentUserId={profile?.id ?? null}
              />
              <TablaPosiciones
                titulo="Solo — Trivia 🤖"
                filas={soloTrivia}
                currentUserId={profile?.id ?? null}
                vacio="Aún nadie ha terminado una partida contra la computadora. ¡Sé el primero!"
              />
            </div>

            <div className="flex flex-col gap-3">
              <PuertaRuleta
                disponible={estadoRuleta.disponible}
                jugandoAhora={estadoRuleta.jugandoAhora}
                esperando={estadoRuleta.esperando}
                notificacionesActivas={notificacionesActivas.has("ruleta")}
              />
              <TablaPosiciones
                titulo="En línea — La Ruleta"
                filas={posicionesRuleta}
                currentUserId={profile?.id ?? null}
              />
              <TablaPosiciones
                titulo="Solo — La Ruleta 🤖"
                filas={soloRuleta}
                currentUserId={profile?.id ?? null}
                vacio="Aún nadie ha terminado una partida contra la computadora. ¡Sé el primero!"
              />
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--color-text-muted)" }}>
              Juegos individuales
            </p>

            <div className="flex flex-col gap-3">
              <div
                className="relative flex flex-col gap-3 p-6 rounded-2xl"
                style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)" }}
              >
                <div className="flex items-center gap-4">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{ background: "rgba(167,139,250,0.08)", border: "1px solid rgba(167,139,250,0.3)" }}
                  >
                    <Puzzle size={20} style={{ color: "#A78BFA" }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-lg font-bold" style={{ color: "var(--color-text)" }}>
                      <Link href="/juegos/ahorcado" className="after:absolute after:inset-0 after:rounded-2xl">
                        Ahorcado del Nuevo Testamento
                      </Link>
                    </h2>
                    <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                      Personajes, lugares, palabras clave y libros — de un jugador
                    </p>
                  </div>
                  <BotonReglas juego="Ahorcado">
                    <ReglasAhorcado />
                  </BotonReglas>
                  <ChevronRight size={18} style={{ color: "var(--color-text-muted)" }} />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <TablaPosiciones
                  titulo="Tabla de posiciones — Ahorcado (Normal)"
                  filas={posicionesAhorcado}
                  currentUserId={profile?.id ?? null}
                  unidadSingular="palabra"
                  unidadPlural="palabras"
                  vacio="Temporada nueva: aún nadie tiene récord en Normal. ¡Sé el primero!"
                />
                <Link
                  href="/juegos/ahorcado#tablas"
                  className="self-end inline-flex items-center gap-1 text-xs font-semibold min-h-11 px-1"
                  style={{ color: "var(--color-primary)" }}
                >
                  Ver todas las tablas <ChevronRight size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
