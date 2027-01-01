"use client";

import { useEffect, useState } from "react";
import type { AudioMixer } from "@/lib/radio-broadcast";

const BAR_COUNT = 14;
const MIN_DB = -48;
// El ruido de piso del mixer ronda -59 dB: por debajo de este umbral se
// considera que no hay sonido real, aunque la señal no sea cero absoluto.
const SILENCE_DB = -50;
const HOLD_MS = 2000;

/**
 * Medidor de lo que de verdad sale a la radio, tomado dentro del mixer
 * (después del volumen). Con sourceKey mide una sola fuente; sin él, la
 * mezcla completa. Usa volumen RMS en vez de frecuencias (AudioLevelMeter)
 * para que el ruido de piso del mixer no encienda barras.
 */
export function RadioLevelMeter({
  mixer,
  sourceKey,
  soundLabel,
  silentLabel,
}: {
  mixer: AudioMixer | null;
  sourceKey?: string;
  soundLabel: string;
  silentLabel: string;
}) {
  const [level, setLevel] = useState(0);
  const [hasSound, setHasSound] = useState(false);

  useEffect(() => {
    if (!mixer) return;
    const meter = mixer.createMeter(sourceKey);
    let lastSoundAt = -Infinity;

    const timer = setInterval(() => {
      const db = meter.readDb();
      if (db > SILENCE_DB) lastSoundAt = performance.now();
      setLevel(Math.max(0, Math.min(1, (db - MIN_DB) / -MIN_DB)));
      // Las pausas cortas entre palabras no cuentan como silencio.
      setHasSound(performance.now() - lastSoundAt < HOLD_MS);
    }, 80);

    return () => {
      clearInterval(timer);
      meter.close();
      setLevel(0);
      setHasSound(false);
    };
  }, [mixer, sourceKey]);

  const activeBars = Math.ceil(level * BAR_COUNT);

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5 flex-1" style={{ height: "10px" }} aria-hidden="true">
        {Array.from({ length: BAR_COUNT }).map((_, i) => (
          <span
            key={i}
            className="flex-1 h-full rounded-sm"
            style={{
              background:
                i >= activeBars
                  ? "var(--color-border)"
                  : i >= BAR_COUNT - 2
                    ? "var(--color-live)"
                    : "var(--color-success)",
            }}
          />
        ))}
      </div>
      <span
        className="text-[10px] font-medium shrink-0"
        style={{ color: hasSound ? "var(--color-success)" : "var(--color-live)" }}
      >
        {hasSound ? soundLabel : silentLabel}
      </span>
    </div>
  );
}
