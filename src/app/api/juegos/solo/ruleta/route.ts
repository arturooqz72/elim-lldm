import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { aceptoReglas, faltaAceptarReglas } from "@/lib/reglas.server";
import { esDificultad } from "@/lib/juegos/solo/config";
import { empezarRuleta, jugarRuleta, siguienteRondaRuleta } from "@/lib/juegos/solo/ruleta.server";

const MAX_RESPUESTA = 200;

// Ruleta contra la computadora. Cada quien solo puede mover su propia
// partida: se busca por la sesión, nunca por un id que mande el navegador.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Inicia sesión para jugar" }, { status: 401 });

  let body: { accion?: unknown; dificultad?: unknown; letra?: unknown; respuesta?: unknown } | null;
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
    r = await empezarRuleta(user.id, body.dificultad);
  } else if (body.accion === "girar" || body.accion === "rival") {
    r = await jugarRuleta(user.id, { accion: body.accion });
  } else if (body.accion === "letra") {
    if (typeof body.letra !== "string") return invalida();
    r = await jugarRuleta(user.id, { accion: "letra", letra: body.letra });
  } else if (body.accion === "resolver") {
    if (typeof body.respuesta !== "string" || body.respuesta.length > MAX_RESPUESTA) return invalida();
    r = await jugarRuleta(user.id, { accion: "resolver", respuesta: body.respuesta });
  } else if (body.accion === "siguiente") {
    r = await siguienteRondaRuleta(user.id);
  } else {
    return invalida();
  }

  if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.status });
  return NextResponse.json(r);
}
