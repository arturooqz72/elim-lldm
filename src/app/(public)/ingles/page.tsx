import { cookies } from "next/headers";
import { createClient, createServiceClient, getProfile } from "@/lib/supabase/server";
import { inglesConfig, inglesPaquetes, pagosActivos } from "@/lib/ingles/config";
import { leerSaldo } from "@/lib/ingles/saldo.server";
import { fraseActual, leerProgreso } from "@/lib/ingles/progreso.server";
import { anonIdValido, COOKIE_PRUEBA, leerPrueba, reclamarPrueba } from "@/lib/ingles/prueba.server";
import { avanceReto, leerRacha, leerReto, mensajesRetoHoy } from "@/lib/ingles/retos.server";
import { InglesChat } from "@/components/ingles/InglesChat";
import { InglesPrueba } from "@/components/ingles/InglesPrueba";
import { InglesNombre } from "@/components/ingles/InglesNombre";
import { alAzar, SALUDOS_NUEVOS, saludoDeRegreso } from "@/lib/ingles/saludos";
import type { EncuestaRespuesta, EncuestaTipo, EncuestasUsuario, InglesMensaje, InglesPerfil, Profile } from "@/types";

export const metadata = { title: "Tutora de Idiomas — Elim LLDM" };

const PERFIL_INICIAL: InglesPerfil = { nivel: "principiante", modo: "conversacion", situacion: "restaurante" };

export default async function InglesPage({ searchParams }: { searchParams: Promise<{ compra?: string }> }) {
  const profile = (await getProfile()) as Profile | null;
  const anonId = anonIdValido((await cookies()).get(COOKIE_PRUEBA)?.value);
  const cfg = inglesConfig();
  const admin = await createServiceClient();
  // El reto ya está guardado (cron diario); solo se genera aquí si faltara.
  const reto = await leerReto(admin);

  // Sin sesión: prueba gratis de unos cuantos mensajes (los cuenta el servidor).
  if (!profile) {
    const prueba = await leerPrueba(admin, anonId);
    return (
      <div className="max-w-3xl mx-auto px-4 py-6 h-[calc(100vh-4rem)]">
        <InglesPrueba
          mensajesIniciales={prueba.mensajes}
          restantesIniciales={prueba.restantes}
          vozRestantesIniciales={prueba.vozRestantes}
          vozDiarios={cfg.vozGratisDiarios}
          pronMaxSegundos={cfg.pronMaxSegundos}
          totalPrueba={cfg.pruebaMensajes}
          gratisDiarios={cfg.gratisDiarios}
          maxCaracteres={cfg.maxCaracteres}
          reclamadoInicial={prueba.reclamado}
          reto={reto}
          saludoInicial={
            prueba.mensajes.length > 0 ? saludoDeRegreso({ racha: 0, retoPendiente: null }) : alAzar(SALUDOS_NUEVOS)
          }
        />
      </div>
    );
  }

  // Con sesión: si este navegador hizo la prueba, su conversación pasa a la
  // cuenta antes de leer el historial (solo la primera vez).
  if (anonId) await reclamarPrueba(admin, anonId, profile.id);

  const { compra } = await searchParams;
  const supabase = await createClient();

  // Cuenta recién creada con el código por correo: primero su nombre.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user?.user_metadata?.nombre_pendiente === true) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-6 h-[calc(100vh-4rem)]">
        <InglesNombre />
      </div>
    );
  }

  const { data: perfilData } = await supabase
    .from("english_perfiles")
    .select("nivel, modo, situacion")
    .eq("user_id", profile.id)
    .maybeSingle();
  const perfil = (perfilData as InglesPerfil | null) ?? PERFIL_INICIAL;

  const [{ data: mensajesData }, saldo, frase, progreso, { data: espera }, avance, mensajesReto, racha, { data: encuestasData }] = await Promise.all([
    supabase
      .from("english_mensajes")
      .select("id, modo, role, content")
      .eq("user_id", profile.id)
      .neq("modo", "reto") // la conversación del reto se carga aparte (solo la de hoy)
      .order("created_at", { ascending: false })
      .limit(200),
    leerSaldo(supabase, profile.id),
    fraseActual(supabase, profile.id, perfil.nivel),
    leerProgreso(supabase, profile.id),
    supabase.from("english_lista_espera").select("user_id").eq("user_id", profile.id).maybeSingle(),
    avanceReto(admin, profile.id),
    mensajesRetoHoy(admin, profile.id),
    leerRacha(admin, profile.id),
    admin.from("english_encuestas").select("tipo, respuesta").eq("user_id", profile.id),
  ]);

  const encuestas: EncuestasUsuario = Object.fromEntries(
    ((encuestasData ?? []) as { tipo: EncuestaTipo; respuesta: EncuestaRespuesta }[]).map((e) => [e.tipo, e.respuesta]),
  );

  const mensajes = ((mensajesData ?? []) as InglesMensaje[]).reverse();
  // La tutora saluda primero (texto ya escrito, sin llamar al modelo). Quien
  // ya practicó antes ve su racha y el reto si todavía no lo hace.
  const yaPractico = mensajes.length > 0 || racha.maxima > 0 || avance.mensajes > 0;
  const saludo = yaPractico
    ? saludoDeRegreso({ racha: racha.actual, retoPendiente: reto && !avance.completado ? reto.titulo : null })
    : alAzar(SALUDOS_NUEVOS);

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 h-[calc(100vh-4rem)]">
      <InglesChat
        displayName={profile.display_name}
        perfilInicial={perfil}
        mensajesIniciales={mensajes}
        saldoInicial={saldo}
        paquetes={inglesPaquetes()}
        maxCaracteres={cfg.maxCaracteres}
        compra={compra === "ok" ? "ok" : compra === "cancelada" ? "cancelada" : null}
        encuestas={encuestas}
        pronMaxSegundos={cfg.pronMaxSegundos}
        fraseInicial={frase}
        progresoInicial={progreso}
        pagosActivos={pagosActivos()}
        enListaEspera={Boolean(espera)}
        reto={reto}
        avanceInicial={avance}
        mensajesRetoIniciales={mensajesReto}
        rachaInicial={racha}
        saludoInicial={saludo}
      />
    </div>
  );
}
