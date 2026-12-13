import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getProfile } from "@/lib/supabase/server";
import { getTablaSolo } from "@/lib/juegos/solo/tabla.server";
import { triviaEnCurso } from "@/lib/juegos/solo/trivia.server";
import { PaginaSolo } from "@/components/juegos/solo/PaginaSolo";
import { TriviaSolo } from "@/components/juegos/solo/TriviaSolo";

export const metadata: Metadata = {
  title: "Trivia: modo Solo — Elim LLDM",
  description: "Trivia bíblica contra la computadora, sin esperar a nadie.",
};

export default async function TriviaSoloPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login?returnUrl=/juegos/solo/trivia");

  const [enCurso, filas] = await Promise.all([triviaEnCurso(profile.id), getTablaSolo("trivia", 10)]);

  return (
    <PaginaSolo juego="trivia" titulo="Trivia" perfil={profile} filas={filas}>
      <TriviaSolo hayPendiente={enCurso !== null} />
    </PaginaSolo>
  );
}
