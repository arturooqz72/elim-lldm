"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { AnswerButtons } from "@/components/arena-publica/AnswerButtons";
import { CountdownCircle } from "@/components/arena-publica/CountdownCircle";
import { ROUND_SECONDS } from "@/lib/arena-publica/config";
import { NIVELES_SOLO, type Dificultad } from "@/lib/juegos/solo/config";
import type { TriviaSoloPublica } from "@/lib/juegos/solo/tipos";
import type { AnswerOption } from "@/types";
import { ElegirNivel } from "./ElegirNivel";
import { ErrorSolo } from "./ErrorSolo";
import { FinPartidaSolo } from "./FinPartidaSolo";
import { MarcadorSolo } from "./MarcadorSolo";
import { pedirSolo } from "./pedirSolo";

export function TriviaSolo({ hayPendiente }: { hayPendiente: boolean }) {
  const router = useRouter();
  const [pendiente, setPendiente] = useState(hayPendiente);
  const [partida, setPartida] = useState<TriviaSoloPublica | null>(null);
  const [terminaEn, setTerminaEn] = useState(0);
  const [elegida, setElegida] = useState<AnswerOption | null>(null);
  const [cargando, setCargando] = useState(false);
  const [verFin, setVerFin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ocupado = useRef(false);

  const pedir = useCallback(async (cuerpo: object) => {
    if (ocupado.current) return;
    ocupado.current = true;
    setCargando(true);
    setError(null);
    const r = await pedirSolo<TriviaSoloPublica>("trivia", cuerpo);
    ocupado.current = false;
    setCargando(false);
    setElegida(null);
    if ("error" in r) {
      setError(r.error);
      return;
    }
    if (r.datos.fase === "pregunta") setTerminaEn(Date.now() + r.datos.restanteMs);
    setPartida(r.datos);
    setPendiente(false);
  }, []);

  const orden = partida?.orden ?? 0;
  const responder = useCallback(
    (respuesta: AnswerOption | null) => {
      if (ocupado.current) return;
      setElegida(respuesta);
      void pedir({ accion: "responder", orden, respuesta });
    },
    [orden, pedir]
  );
  const seAcabo = useCallback(() => responder(null), [responder]);

  function empezar(dificultad: Dificultad) {
    setVerFin(false);
    void pedir({ accion: "empezar", dificultad });
  }

  if (!partida) {
    return (
      <div className="flex flex-col gap-4">
        <ElegirNivel
          juego="trivia"
          cargando={cargando}
          onEmpezar={empezar}
          onContinuar={pendiente ? () => void pedir({ accion: "retomar" }) : undefined}
        />
        <ErrorSolo texto={error} />
      </div>
    );
  }

  if (partida.fin && verFin) {
    return (
      <FinPartidaSolo
        fin={partida.fin}
        marcador={partida.marcador}
        enLineaHref="/arena-abierta"
        onOtra={() => {
          setPartida(null);
          router.refresh();
        }}
      />
    );
  }

  const rev = partida.revelacion;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-xs font-semibold" style={{ color: "var(--color-text-muted)" }}>
        <span>
          Pregunta {partida.orden} de {partida.total}
        </span>
        <span>{NIVELES_SOLO[partida.dificultad].nombre}</span>
      </div>
      <MarcadorSolo marcador={partida.marcador} />

      {partida.fase === "pregunta" && (
        <CountdownCircle key={partida.orden} endsAt={terminaEn} totalSeconds={ROUND_SECONDS} onExpire={seAcabo} />
      )}

      <h2 className="text-xl font-bold text-center" style={{ color: "var(--color-text)" }}>
        {partida.pregunta}
      </h2>

      {rev && (
        <div className="text-sm text-center flex flex-col gap-1" aria-live="polite" style={{ color: "var(--color-text-muted)" }}>
          <p
            className="text-base font-bold"
            style={{ color: rev.misPuntos > 0 ? "var(--color-success)" : "var(--color-destructive)" }}
          >
            {rev.misPuntos > 0 ? `¡Correcto! +${rev.misPuntos}` : rev.mia ? "Incorrecto" : "Se acabó el tiempo"}
          </p>
          <p>{rev.rivalAcerto ? `La computadora acertó: +${rev.rivalPuntos}` : "La computadora falló"}</p>
          {rev.referencia && <p>📖 {rev.referencia}</p>}
        </div>
      )}

      <AnswerButtons
        opciones={partida.opciones}
        selected={rev ? rev.mia : elegida}
        correct={rev?.correcta ?? null}
        disabled={cargando || partida.fase === "revelada"}
        loading={cargando}
        onAnswer={responder}
      />
      <ErrorSolo texto={error} />

      {rev && (
        <button
          type="button"
          onClick={() => (partida.fin ? setVerFin(true) : void pedir({ accion: "siguiente" }))}
          disabled={cargando}
          className="w-full min-h-12 rounded-2xl font-bold flex items-center justify-center gap-2"
          style={{ background: "var(--color-primary)", color: "#000" }}
        >
          {cargando ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <>
              {partida.fin ? "Ver resultado" : "Siguiente pregunta"} <ArrowRight size={18} />
            </>
          )}
        </button>
      )}
    </div>
  );
}
