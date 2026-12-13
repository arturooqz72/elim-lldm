import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aceptoReglas, faltaAceptarReglas } from "@/lib/reglas.server";
import { esDificultad } from "@/lib/juegos/solo/config";
import { contestarTrivia, empezarTrivia, retomarTrivia, siguientePreguntaTrivia } from "@/lib/juegos/solo/trivia.server";
import type { AnswerOption } from "@/types";

const OPCIONES: unknown[] = ["a", "b", "c", "d"];

// Trivia contra la computadora. Cada quien solo puede mover su propia
// partida: se busca por la sesión, nunca por un id que mande el navegador.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para jugar" }, { status: 401 });

  let body: { accion?: unknown; dificultad?: unknown; orden?: unknown; respuesta?: unknown } | null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const invalida = () => NextResponse.json({ error: "Solicitud inválida" }, { status: 400 });
  if (!body) return invalida();

  let r;
  if (body.accion === "empezar") {
    if (!esDificultad(body.dificultad)) return invalida();
    if (!(await aceptoReglas(user.id))) return faltaAceptarReglas();
    r = await empezarTrivia(user.id, body.dificultad);
  } else if (body.accion === "retomar") {
    r = await retomarTrivia(user.id);
  } else if (body.accion === "responder") {
    const { orden, respuesta } = body;
    if (typeof orden !== "number" || (respuesta !== null && !OPCIONES.includes(respuesta))) return invalida();
    r = await contestarTrivia(user.id, orden, respuesta as AnswerOption | null);
  } else if (body.accion === "siguiente") {
    r = await siguientePreguntaTrivia(user.id);
  } else {
    return invalida();
  }

  if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(r);
}
