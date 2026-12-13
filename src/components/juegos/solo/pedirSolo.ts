import type { JuegoSolo } from "@/lib/juegos/solo/config";

/** Manda una jugada al servidor. Nunca lanza: devuelve el error en español. */
export async function pedirSolo<T>(juego: JuegoSolo, cuerpo: object): Promise<{ datos: T } | { error: string }> {
  try {
    const res = await fetch(`/api/juegos/solo/${juego}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
    });
    const datos = await res.json().catch(() => null);
    if (!res.ok || !datos) return { error: (datos as { error?: string } | null)?.error ?? "Algo falló. Intenta otra vez." };
    return { datos: datos as T };
  } catch {
    return { error: "Sin conexión. Revisa tu internet e intenta otra vez." };
  }
}
