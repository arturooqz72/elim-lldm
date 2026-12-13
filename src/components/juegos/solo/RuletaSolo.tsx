"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Board } from "@/components/ruleta/Board";
import { Letters } from "@/components/ruleta/Letters";
import { ResolverPanel } from "@/components/ruleta/ResolverPanel";
import { Wheel } from "@/components/ruleta/Wheel";
import { NIVELES_SOLO, NOMBRE_RIVAL, type Dificultad } from "@/lib/juegos/solo/config";
import type { JugadaRuleta, RuletaSoloPublica } from "@/lib/juegos/solo/tipos";
import { playCorrectSound, playLandSound, playWinSound, playWrongSound, unlockAudioContext } from "@/lib/ruleta/sound.client";
import { SPIN_ANIMATION_MS, VOWEL_COST } from "@/lib/ruleta/wheel";
import { ElegirNivel } from "./ElegirNivel";
import { ErrorSolo } from "./ErrorSolo";
import { FinPartidaSolo } from "./FinPartidaSolo";
import { MarcadorSolo } from "./MarcadorSolo";
import { pedirSolo } from "./pedirSolo";

interface Respuesta {
  estado: RuletaSoloPublica;
  jugada: JugadaRuleta | null;
}

/** Pausa antes de cada jugada de la computadora, para alcanzar a leer. */
const PAUSA_RIVAL_MS = 1800;
const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function sonar(estado: RuletaSoloPublica, jugada: JugadaRuleta) {
  if (estado.fase === "ronda_fin") playWinSound();
  else if (!jugada.bien) playWrongSound();
  else if (jugada.quien === "yo" && jugada.segmento !== null) playLandSound();
  else playCorrectSound();
}

export function RuletaSolo({ inicial }: { inicial: RuletaSoloPublica | null }) {
  const router = useRouter();
  const [pendiente, setPendiente] = useState(inicial);
  const [partida, setPartida] = useState<RuletaSoloPublica | null>(null);
  const [mensaje, setMensaje] = useState("");
  const [giro, setGiro] = useState<{ segmento: number | null; token: number }>({ segmento: null, token: 0 });
  const [cargando, setCargando] = useState(false);
  const [verFin, setVerFin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ocupado = useRef(false);
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const pedir = useCallback(async (cuerpo: object) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setCargando(true);
    setError(null);
    const r = await pedirSolo<Respuesta>("ruleta", cuerpo);
    if (!montado.current) return;
    if ("error" in r) {
      setError(r.error);
    } else {
      const { estado, jugada } = r.datos;
      // Primero gira la ruleta y después se muestra lo que pasó.
      if (jugada && jugada.segmento !== null) {
        setMensaje(jugada.quien === "rival" ? `${NOMBRE_RIVAL} está girando…` : "Girando…");
        setGiro((g) => ({ segmento: jugada.segmento, token: g.token + 1 }));
        await esperar(SPIN_ANIMATION_MS);
        if (!montado.current) return;
      }
      if (jugada) sonar(estado, jugada);
      setMensaje(jugada?.mensaje ?? (estado.turno === "yo" ? "Es tu turno: gira la ruleta." : "Empieza la computadora."));
      setPartida(estado);
      setPendiente(null);
    }
    ocupado.current = false;
    setCargando(false);
  }, []);

  const tocaRival = partida?.fase === "jugando" && partida.turno === "rival" && !cargando && !error;
  useEffect(() => {
    if (!tocaRival) return;
    const t = setTimeout(() => void pedir({ accion: "rival" }), PAUSA_RIVAL_MS);
    return () => clearTimeout(t);
  }, [tocaRival, pedir]);

  function empezar(dificultad: Dificultad) {
    unlockAudioContext();
    setVerFin(false);
    setGiro({ segmento: null, token: 0 });
    void pedir({ accion: "empezar", dificultad });
  }

  function continuar() {
    if (!pendiente) return;
    unlockAudioContext();
    setMensaje(pendiente.turno === "yo" ? "Es tu turno." : "Le toca a la computadora.");
    setPartida(pendiente);
    setPendiente(null);
  }

  if (!partida) {
    return (
      <div className="flex flex-col gap-4">
        <ElegirNivel juego="ruleta" cargando={cargando} onEmpezar={empezar} onContinuar={pendiente ? continuar : undefined} />
        <ErrorSolo texto={error} />
      </div>
    );
  }

  if (partida.fin && verFin) {
    return (
      <FinPartidaSolo
        fin={partida.fin}
        marcador={partida.marcador}
        enLineaHref="/ruleta"
        onOtra={() => {
          setPartida(null);
          router.refresh();
        }}
      />
    );
  }

  const jugando = partida.fase === "jugando";
  const miTurno = jugando && partida.turno === "yo" && !cargando;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold" style={{ color: "var(--color-text-muted)" }}>
        <span>
          Ronda {partida.ronda} de {partida.rondas}: {partida.categoria}
        </span>
        <span>{NIVELES_SOLO[partida.dificultad].nombre}</span>
      </div>
      <MarcadorSolo marcador={partida.marcador} turno={jugando ? partida.turno : null} />
      <p
        className="text-sm text-center min-h-10 flex items-center justify-center"
        aria-live="polite"
        style={{ color: "var(--color-text)" }}
      >
        {mensaje}
      </p>

      {jugando ? (
        <>
          <Wheel
            spinToSegment={giro.segmento}
            spinToken={giro.token}
            onSpinClick={() => void pedir({ accion: "girar" })}
            canSpin={miTurno && !partida.giroUsado}
          />
          <Board tiles={partida.tablero} />
          <Letters
            letrasProbadas={partida.letras}
            canGuessConsonant={miTurno && partida.puedeConsonante}
            canAffordVowel={miTurno && partida.marcador.yo >= VOWEL_COST}
            disabled={!miTurno}
            onGuess={(letra) => void pedir({ accion: "letra", letra })}
          />
          {miTurno && <ResolverPanel onResolver={(respuesta) => pedir({ accion: "resolver", respuesta })} />}
        </>
      ) : (
        <div
          className="flex flex-col items-center gap-4 text-center rounded-2xl p-6"
          style={{ background: "var(--color-surface)", border: "1px solid var(--color-primary)" }}
        >
          <p className="text-sm font-semibold" style={{ color: "var(--color-text-muted)" }}>
            {partida.ganadorRonda === "yo" ? "¡Ganaste la ronda!" : "La computadora ganó la ronda"}
          </p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>
            {partida.frase}
          </p>
          <button
            type="button"
            onClick={() => (partida.fin ? setVerFin(true) : void pedir({ accion: "siguiente" }))}
            disabled={cargando}
            className="w-full min-h-12 rounded-2xl font-bold flex items-center justify-center gap-2"
            style={{ background: "var(--color-primary)", color: "#000" }}
          >
            {partida.fin ? "Ver resultado" : "Siguiente ronda"} <ArrowRight size={18} />
          </button>
        </div>
      )}

      <ErrorSolo texto={error} />
      {error && jugando && partida.turno === "rival" && (
        <button
          type="button"
          onClick={() => setError(null)}
          className="min-h-11 rounded-xl font-semibold"
          style={{ background: "var(--color-surface-elevated)", border: "1px solid var(--color-border)", color: "var(--color-text)" }}
        >
          Reintentar
        </button>
      )}
    </div>
  );
}
