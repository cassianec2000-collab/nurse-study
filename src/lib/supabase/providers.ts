import "server-only";
import { SUPABASE_KEY, SUPABASE_URL, isSupabaseConfigured } from "./config";

/**
 * Pergunta ao Supabase se o login com Google está ligado.
 * Assim o botão "Entrar com Google" só aparece quando funciona.
 * (A resposta é guardada por 5 minutos.)
 */
export async function isGoogleEnabled(): Promise<boolean> {
  if (!isSupabaseConfigured()) return true; // no modo demonstração mostramos o botão
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_KEY },
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { external?: { google?: boolean } };
    return Boolean(data.external?.google);
  } catch {
    return false;
  }
}
