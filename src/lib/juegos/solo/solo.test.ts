// Pruebas de la lógica del modo Solo, sin base de datos. Correr con:
//   npx tsx --conditions=react-server --test src/lib/juegos/solo/solo.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { WHEEL_SEGMENTS } from "@/lib/ruleta/wheel";
import { DIFICULTADES_ORDEN, puntosLigaSolo, puntosTablaSolo, TRIVIA_SOLO_PREGUNTAS } from "./config";
import { nuevaTrivia, responderTrivia, siguienteTrivia, triviaPublica, triviaTerminada, type PreguntaSolo } from "./trivia-logica";
import {
  elegirLetra,
  girar,
  jugarRival,
  nuevaRuleta,
  resolver,
  ruletaPublica,
  ruletaTerminada,
  siguienteRonda,
  type EstadoRuleta,
  type Resultado,
} from "./ruleta-logica";

const P: PreguntaSolo = {
  id: "p1",
  pregunta: "¿Quién construyó el arca?",
  opciones: { a: "Noé", b: "Moisés", c: "David", d: "Pablo" },
  correcta: "a",
  referencia: "Génesis 6:22",
  categoria: "personajes",
};
const F = { categoria: "Versiculo Biblico", frase: "DIOS ES AMOR" };
const enCasilla = (i: number) => () => (i + 0.5) / WHEEL_SEGMENTS.length;
const BANCARROTA = WHEEL_SEGMENTS.findIndex((s) => s.type === "bancarrota");
const PIERDE = WHEEL_SEGMENTS.findIndex((s) => s.type === "pierde_turno");

function ok(r: Resultado): EstadoRuleta {
  assert.ok(!("error" in r), "error" in r ? r.error : "");
  return r.estado;
}

test("puntos: multiplicador y mitad de la Liga con tope", () => {
  assert.deepEqual(DIFICULTADES_ORDEN.map((d) => puntosTablaSolo(1000, d)), [1000, 2000, 3000]);
  assert.deepEqual([0, 1, 7, 10, 20, 90].map(puntosLigaSolo), [0, 0, 3, 5, 10, 10]);
});

test("trivia: acierto rápido, fallo, y respuesta fuera de tiempo", () => {
  const e = nuevaTrivia(P, 0);
  assert.equal(responderTrivia(e, "a", "normal", 0, () => 0.99).marcador.yo, 1000);
  assert.equal(responderTrivia(e, "b", "normal", 0, () => 0.99).marcador.yo, 0);
  const tarde = responderTrivia(e, "a", "normal", 20_000, () => 0.99);
  assert.equal(tarde.marcador.yo, 0);
  assert.equal(tarde.ultima?.mia, null);
});

test("trivia: la segunda respuesta no cuenta y la computadora acierta según el nivel", () => {
  const e = responderTrivia(nuevaTrivia(P, 0), "b", "facil", 0, () => 0.5);
  assert.equal(e.ultima?.rivalAcerto, false);
  assert.equal(responderTrivia(nuevaTrivia(P, 0), "b", "dificil", 0, () => 0.5).ultima?.rivalAcerto, true);
  assert.equal(responderTrivia(e, "a", "facil", 0), e);
});

test("trivia: el estado público no lleva la respuesta antes de contestar", () => {
  const texto = JSON.stringify(triviaPublica(nuevaTrivia(P, 0), "normal", 0));
  assert.ok(!texto.includes("correcta") && !texto.includes("Génesis"));
});

test("trivia: termina en la última pregunta", () => {
  let e = nuevaTrivia(P, 0);
  for (let i = 1; i <= TRIVIA_SOLO_PREGUNTAS; i++) {
    e = responderTrivia(e, "a", "normal", 0);
    assert.equal(triviaTerminada(e), i === TRIVIA_SOLO_PREGUNTAS);
    if (!triviaTerminada(e)) e = siguienteTrivia(e, P, 0);
  }
  assert.equal(e.correctas, TRIVIA_SOLO_PREGUNTAS);
});

test("ruleta: girar, acertar, fallar y casillas especiales", () => {
  const e = nuevaRuleta(F);
  assert.ok("error" in elegirLetra(e, "yo", "S"));
  const girada = ok(girar(e, "yo", enCasilla(0)));
  assert.ok("error" in girar(girada, "yo"));
  const conS = ok(elegirLetra(girada, "yo", "S"));
  assert.equal(conS.marcador.yo, 600); // 2 S de 300
  assert.equal(conS.turno, "yo");
  assert.equal(ok(elegirLetra(girada, "yo", "Z")).turno, "rival");
  const quiebra = ok(girar(conS, "yo", enCasilla(BANCARROTA)));
  assert.deepEqual([quiebra.marcador.yo, quiebra.turno], [0, "rival"]);
  const pierde = ok(girar(conS, "yo", enCasilla(PIERDE)));
  assert.deepEqual([pierde.marcador.yo, pierde.turno], [600, "rival"]);
});

test("ruleta: la vocal se cobra solo si está y exige puntos", () => {
  const e = { ...nuevaRuleta(F), marcador: { yo: 800, rival: 0 } };
  assert.equal(ok(elegirLetra(e, "yo", "O")).marcador.yo, 100);
  const sinU = ok(elegirLetra(e, "yo", "U"));
  assert.deepEqual([sinU.marcador.yo, sinU.turno], [800, "rival"]);
  assert.ok("error" in elegirLetra(nuevaRuleta(F), "yo", "O"));
});

test("ruleta: resolver bien cierra la ronda; mal pasa el turno", () => {
  const e = nuevaRuleta(F);
  const bien = ok(resolver(e, "yo", "dios es amor"));
  assert.deepEqual([bien.fase, bien.ganadorRonda, bien.marcador.yo, bien.ligaEnLinea], ["ronda_fin", "yo", 500, 5]);
  assert.equal(ok(resolver(e, "yo", "dios es fiel")).turno, "rival");
  assert.ok("error" in resolver(e, "rival", "dios es amor"));
});

test("ruleta: el estado público no lleva la frase mientras se juega", () => {
  const texto = JSON.stringify(ruletaPublica(nuevaRuleta(F), "normal"));
  assert.ok(!texto.includes("AMOR") && !texto.includes('"char":"D"'));
});

test("ruleta: las letras de la computadora no dependen de la frase", () => {
  const letra = (frase: string) => {
    const r = jugarRival({ ...nuevaRuleta({ ...F, frase }), turno: "rival" }, "dificil", () => 0.01);
    assert.ok(!("error" in r));
    return r.estado.letras;
  };
  assert.deepEqual(letra("DIOS ES AMOR"), letra("WYK"));
});

test("ruleta: partidas completas siempre terminan", () => {
  for (const d of DIFICULTADES_ORDEN) {
    for (let n = 0; n < 300; n++) {
      let e = nuevaRuleta({ categoria: "x", frase: "YO SOY EL CAMINO LA VERDAD Y LA VIDA" });
      let pasos = 0;
      while (!ruletaTerminada(e)) {
        assert.ok(++pasos < 2000, "la partida no termina");
        if (e.fase === "ronda_fin") e = siguienteRonda(e, F);
        else if (e.turno === "rival") e = ok(jugarRival(e, d));
        else e = ok(resolver(e, "yo", "no sé"));
        assert.ok(e.marcador.yo >= 0 && e.marcador.rival >= 0);
      }
    }
  }
});
