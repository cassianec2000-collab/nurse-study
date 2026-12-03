"use client";
/**
 * Conexão com o Supabase (banco + login + fotos).
 * A chave pública pode aparecer no navegador: quem protege os dados são as regras RLS
 * do banco (cada amiga só enxerga as próprias linhas e as próprias fotos).
 * Sem estas variáveis, o app roda em "modo demonstração", salvando tudo só no celular.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseConfigured = URL.startsWith("https://") && KEY.length > 20;
export const PHOTO_BUCKET = "fotos";

let client: SupabaseClient | null = null;
export function supa(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  // A sessão fica guardada no aparelho: o app abre logado mesmo sem internet
  client ??= createClient(URL, KEY, { auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true, autoRefreshToken: true } });
  return client;
}

/** Pergunta ao Supabase se o login com Google está ligado (evita a tela de erro em inglês). */
export async function googleEnabled(): Promise<boolean | null> {
  try {
    const r = await fetch(`${URL}/auth/v1/settings`, { headers: { apikey: KEY } });
    if (!r.ok) return null;
    const j = (await r.json()) as { external?: { google?: boolean } };
    return !!j.external?.google;
  } catch {
    return null;
  }
}
