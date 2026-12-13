import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/supabase/server";
import { getTablaSolo } from "@/lib/juegos/solo/tabla.server";
import { ruletaEnCurso } from "@/lib/juegos/solo/ruleta.server";
import { PaginaSolo } from "@/components/juegos/solo/PaginaSolo";
import { RuletaSolo } from "@/components/juegos/solo/RuletaSolo";

export const metadata: Metadata = {
  title: "La Ruleta: modo Solo — Elim LLDM",
  description: "La Ruleta bíblica contra la computadora, sin esperar a nadie.",
};

export default async function RuletaSoloPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?returnUrl=/juegos/solo/ruleta");

  const [enCurso, filas] = await Promise.all([ruletaEnCurso(profile.id), getTablaSolo("ruleta", 10)]);

  return (
    <PaginaSolo juego="ruleta" titulo="La Ruleta" perfil={profile} filas={filas}>
      <RuletaSolo inicial={enCurso} />
    </PaginaSolo>
  );
}
