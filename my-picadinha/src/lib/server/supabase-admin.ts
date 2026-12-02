import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const SECRET = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

/** Cliente com a chave SECRETA (só no servidor): apagar contas e enviar lembretes */
export function admin(): SupabaseClient | null {
  if (!URL || !SECRET) return null;
  return createClient(URL, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Confere quem está chamando a rota (pelo token de login enviado pelo app) */
export async function userFromRequest(req: Request): Promise<{ id: string } | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token || !URL) return null;
  const res = await fetch(`${URL}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: PUBLIC_KEY },
    signal: AbortSignal.timeout(6000),
  }).catch(() => null);
  if (!res?.ok) return null;
  const u = (await res.json()) as { id?: string };
  return u.id ? { id: u.id } : null;
}

export const supabaseConfigured = () => Boolean(URL && PUBLIC_KEY);
