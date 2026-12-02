/**
 * Tela de entrar / criar conta / recuperar senha (e-mail e Google, via Supabase).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthForms } from "./auth-forms";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/auth-errors";
import { isGoogleEnabled } from "@/lib/supabase/providers";

export const metadata: Metadata = { title: "Entrar" };

const NOTICES: Record<string, string> = {
  link: "Esse link não funcionou ou expirou. Tente entrar de novo ou peça um novo link.",
  google: "Não consegui abrir o login do Google. Tente de novo em instantes.",
  "google-desligado": "O login com Google ainda não está ativo. Por enquanto, crie sua conta com e-mail e senha.",
  config: "O login ainda não está ligado (modo demonstração).",
  apagada: "Sua conta e todos os seus dados foram apagados. Sentiremos sua falta! 💜",
};

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const [params, google] = await Promise.all([searchParams, isGoogleEnabled()]);
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const next = first(params.next) ?? "/";
  const notice = NOTICES[first(params.erro) ?? ""] ?? (first(params.conta) === "apagada" ? NOTICES.apagada : undefined);

  return (
    <div className="grid min-h-dvh md:grid-cols-[0.9fr_1.1fr]">
      {/* Lado ilustrado (computador) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#5b3fb0] via-[#8b6fe0] to-[#e9a3c6] p-10 text-white md:flex md:flex-col md:justify-between lg:p-12">
        <div className="absolute -left-20 bottom-10 h-72 w-72 rounded-full bg-white/10" aria-hidden />
        <div className="absolute right-10 top-24 h-40 w-40 rounded-full bg-[#7fe0d0]/30 blur-2xl" aria-hidden />
        <span className="relative w-fit rounded-3xl bg-white/90 px-4 py-3">
          <Logo />
        </span>
        <div className="relative">
          <p className="font-display text-4xl font-semibold leading-tight">
            Estude conversando.
            <br />
            Brilhe no estágio.
          </p>
          <p className="mt-4 max-w-md text-white/85">
            Tutor de voz, questões estilo prova, flashcards e guias de estágio: tudo em um só lugar, feito para estudantes de Enfermagem.
          </p>
        </div>
        <p className="relative text-sm text-white/70">Gratuito para estudantes · seus dados são só seus</p>
      </aside>

      {/* Formulário */}
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between md:justify-end">
          <span className="md:hidden">
            <Logo compact />
          </span>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <AuthForms next={safeNextPath(next)} configured={isSupabaseConfigured()} notice={notice} google={google} />

          <p className="mt-8 text-center text-xs text-muted">
            Ao continuar você concorda com os{" "}
            <Link href="/privacidade" className="underline">
              Termos de Uso e a Política de Privacidade
            </Link>{" "}
            (LGPD). Ferramenta de estudo: não substitui professores nem preceptores.
          </p>
        </div>
      </main>
    </div>
  );
}
