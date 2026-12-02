"use server";
/**
 * Login, cadastro, Google e recuperação de senha.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath, translateAuthError } from "@/lib/auth-errors";
import { isGoogleEnabled } from "@/lib/supabase/providers";
import type { ActionState } from "@/lib/actions";

const NOT_CONFIGURED: ActionState = {
  ok: false,
  message: "O login ainda não está ligado (modo demonstração). Toque em “Ver demonstração” para explorar o app.",
};

/** Endereço do site (ex.: https://nurse-study.vercel.app), para montar os links de e-mail */
async function siteUrl(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const val = (form: FormData, key: string) => String(form.get(key) ?? "").trim();

export async function signIn(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const supabase = await createClient();
  const { error } = await supabase.auth
    .signInWithPassword({ email: val(form, "email"), password: String(form.get("password") ?? "") })
    .catch((e: Error) => ({ error: e }));
  if (error) {
    console.error("[login]", error.message);
    return { ok: false, message: translateAuthError(error.message) };
  }
  redirect(safeNextPath(val(form, "next")));
}

export async function signUp(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const name = val(form, "name").slice(0, 80);
  const email = val(form, "email");
  const password = String(form.get("password") ?? "");
  if (!name) return { ok: false, message: "Diga como você quer ser chamada." };
  if (password.length < 8) return { ok: false, message: translateAuthError("password should be at least") };
  if (form.get("terms") !== "on") {
    return { ok: false, message: "Para criar a conta, aceite os Termos e a Política de Privacidade." };
  }
  const supabase = await createClient();
  const { data, error } = await supabase.auth
    .signUp({
    email,
    password,
    options: {
      data: { full_name: name, accepted_terms_at: new Date().toISOString() },
      emailRedirectTo: `${await siteUrl()}/auth/callback`,
    },
  })
    .catch((e: Error) => ({ data: { session: null }, error: e }));
  if (error) {
    console.error("[cadastro]", error.message); // aparece nos logs da Vercel
    return { ok: false, message: translateAuthError(error.message) };
  }
  if (data.session) redirect("/"); // confirmação de e-mail desligada: já entra
  return { ok: true, message: `Quase lá! Enviamos um link para ${email}. Abra o e-mail e toque nele para ativar sua conta.` };
}

export async function signInWithGoogle(form: FormData) {
  if (!isSupabaseConfigured()) redirect("/entrar?erro=config");
  if (!(await isGoogleEnabled())) redirect("/entrar?erro=google-desligado");
  const supabase = await createClient();
  const next = safeNextPath(val(form, "next"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error || !data.url) redirect("/entrar?erro=google");
  redirect(data.url);
}

export async function sendPasswordReset(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(val(form, "email"), {
    redirectTo: `${await siteUrl()}/auth/callback?next=/conta/nova-senha`,
  });
  if (error) return { ok: false, message: translateAuthError(error.message) };
  // Mesma mensagem exista ou não a conta (não revelamos quem tem cadastro)
  return { ok: true, message: "Se houver uma conta com este e-mail, você vai receber um link para criar uma nova senha." };
}

export async function updatePassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured()) return NOT_CONFIGURED;
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { ok: false, message: translateAuthError("password should be at least") };
  if (password !== String(form.get("confirm") ?? "")) return { ok: false, message: "As duas senhas não são iguais." };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { ok: false, message: translateAuthError(error.message) };
  return { ok: true, message: "Senha alterada com sucesso!" };
}
