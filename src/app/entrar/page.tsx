/**
 * Tela de entrar / criar conta (Etapa 1: só o visual).
 * Na Etapa 2 ela passa a funcionar com o Supabase (e-mail e Google).
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Lock, Mail } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { btn } from "@/components/ui";

export const metadata: Metadata = { title: "Entrar" };

export default function EntrarPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* Lado ilustrado (computador) */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#5b3fb0] via-[#8b6fe0] to-[#e9a3c6] p-12 text-white lg:flex lg:flex-col lg:justify-between">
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
        <div className="flex items-center justify-between lg:justify-end">
          <span className="lg:hidden">
            <Logo compact />
          </span>
          <ThemeToggle />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-display text-3xl font-semibold">Que bom te ver! 💜</h1>
          <p className="mt-2 text-muted">Entre para continuar seus estudos.</p>

          <button type="button" className={btn.ghost + " mt-8 min-h-12 w-full"}>
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
            </svg>
            Entrar com Google
          </button>

          <div className="my-6 flex items-center gap-3 text-sm text-muted">
            <span className="h-px flex-1 bg-line" /> ou com e-mail <span className="h-px flex-1 bg-line" />
          </div>

          <form className="space-y-4">
            <label className="block" htmlFor="email">
              <span className="text-sm font-medium">E-mail</span>
              <span className="mt-1 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 focus-within:border-primary">
                <Mail size={18} className="text-muted" aria-hidden />
                <input id="email" type="email" autoComplete="email" placeholder="voce@email.com" className="min-h-12 w-full bg-transparent outline-none" />
              </span>
            </label>
            <label className="block" htmlFor="senha">
              <span className="text-sm font-medium">Senha</span>
              <span className="mt-1 flex items-center gap-2 rounded-2xl border border-line bg-surface px-4 focus-within:border-primary">
                <Lock size={18} className="text-muted" aria-hidden />
                <input id="senha" type="password" autoComplete="current-password" placeholder="••••••••" className="min-h-12 w-full bg-transparent outline-none" />
              </span>
            </label>
            <Link href="/" className={btn.primary + " w-full"}>
              Entrar
            </Link>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Ainda não tem conta?{" "}
            <Link href="/entrar" className="font-semibold text-primary-text hover:underline">
              Criar conta grátis
            </Link>
          </p>
          <p className="mt-8 text-center text-xs text-muted">
            Ao continuar você concorda com os Termos de Uso e a Política de Privacidade (LGPD). Ferramenta de estudo: não
            substitui professores nem preceptores.
          </p>
        </div>
      </main>
    </div>
  );
}
