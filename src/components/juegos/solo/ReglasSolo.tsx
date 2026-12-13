import { ROUND_SECONDS } from "@/lib/arena-publica/config";
import { RESOLVE_BONUS, VOWEL_COST } from "@/lib/ruleta/wheel";
import {
  descripcionNivel,
  LIGA_SOLO_MAX_POR_PARTIDA,
  NIVELES_ORDEN,
  NIVELES_SOLO,
  RULETA_SOLO_RONDAS,
  TRIVIA_SOLO_PREGUNTAS,
  type JuegoSolo,
} from "@/lib/juegos/solo/config";

/** "Cómo se juega" contra la computadora. Las cifras salen de la configuración. */
export function ReglasSolo({ juego }: { juego: JuegoSolo }) {
  return (
    <div className="flex flex-col gap-4 text-sm" style={{ color: "var(--color-text)" }}>
      {juego === "trivia" ? (
        <p>
          {TRIVIA_SOLO_PREGUNTAS} preguntas bíblicas contra la computadora, de {ROUND_SECONDS} segundos cada una. Mientras
          más rápido aciertes, más ganas: de 100 a 1,000 puntos.
        </p>
      ) : (
        <p>
          {RULETA_SOLO_RONDAS} rondas contra la computadora, por turnos y sin reloj. Gira, pide consonantes, compra vocales
          por {VOWEL_COST} puntos y resuelve la frase para ganar {RESOLVE_BONUS} más. BANCARROTA te quita todos tus puntos.
        </p>
      )}
      <ul className="list-disc pl-5 flex flex-col gap-1">
        {NIVELES_ORDEN.map((d) => (
          <li key={d}>
            <strong>{NIVELES_SOLO[d].nombre}:</strong> {descripcionNivel(juego, d)}
          </li>
        ))}
      </ul>
      <p>
        Al terminar, ganes o pierdas, tus puntos van a la tabla Solo, aparte de la de en línea. Si dejas la partida a medias
        no suma, pero puedes continuarla después.
      </p>
      <p style={{ color: "var(--color-text-muted)" }}>
        Para la Liga de Iglesias vale la mitad que en línea, hasta {LIGA_SOLO_MAX_POR_PARTIDA} puntos por partida.
      </p>
    </div>
  );
}
