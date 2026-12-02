"use client";
/**
 * Formulários de Entrar / Criar conta / Esqueci a senha.
 */
import { useState } from "react";
import Link from "next/link";
import { Lock, Mail, UserRound } from "lucide-react";
import { Field, FormMessage, SubmitButton, inputClass, useKeepFormAction } from "@/components/form-bits";
import { btn, cx } from "@/components/ui";
import { sendPasswordReset, signIn, signInWithGoogle, signUp } from "./actions";

type Tab = "entrar" | "criar" | "senha";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function AuthForms({ next, configured, notice, google }: { next: string; configured: boolean; notice?: string; google: boolean }) {
  const [tab, setTab] = useState<Tab>("entrar");
  const [loginState, loginSubmit, loginPending] = useKeepFormAction(signIn);
  const [signupState, signupSubmit, signupPending] = useKeepFormAction(signUp);
  const [resetState, resetSubmit, resetPending] = useKeepFormAction(sendPasswordReset);

  const titles: Record<Tab, [string, string]> = {
    entrar: ["Que bom te ver! 💜", "Entre para continuar seus estudos."],
    criar: ["Crie sua conta grátis", "Leva menos de um minuto."],
    senha: ["Esqueceu a senha?", "Sem problema: mandamos um link para você criar outra."],
  };

  return (
    <div>
      <h1 className="font-display text-3xl font-semibold">{titles[tab][0]}</h1>
      <p className="mt-2 text-muted">{titles[tab][1]}</p>

      {notice && <p className="mt-4 rounded-2xl bg-amber px-4 py-3 text-sm font-medium text-amber-strong">{notice}</p>}

      {!configured && (
        <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4 text-sm">
          <p className="font-semibold">Modo demonstração</p>
          <p className="mt-1 text-muted">O login será ligado quando o Supabase for conectado. Enquanto isso, explore o app com dados de exemplo.</p>
          <Link href="/" className={btn.soft + " mt-3 w-full"}>
            Ver demonstração
          </Link>
        </div>
      )}

      {tab !== "senha" && google && (
        <>
          <form action={signInWithGoogle}>
            <input type="hidden" name="next" value={next} />
            <SubmitButton variant="ghost" pendingText="Abrindo o Google…" className="mt-6 min-h-12 w-full">
              <GoogleIcon /> {tab === "criar" ? "Criar conta com Google" : "Entrar com Google"}
            </SubmitButton>
          </form>
          <div className="my-6 flex items-center gap-3 text-sm text-muted">
            <span className="h-px flex-1 bg-line" /> ou com e-mail <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      {tab === "entrar" && (
        <form onSubmit={loginSubmit} className="space-y-4">
          <input type="hidden" name="next" value={next} />
          <Field label="E-mail" icon={<Mail size={18} className="text-muted" aria-hidden />}>
            <input name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className={inputClass} />
          </Field>
          <Field label="Senha" icon={<Lock size={18} className="text-muted" aria-hidden />}>
            <input name="password" type="password" required autoComplete="current-password" placeholder="••••••••" className={inputClass} />
          </Field>
          <button type="button" onClick={() => setTab("senha")} className="text-sm font-semibold text-primary-text hover:underline">
            Esqueci minha senha
          </button>
          <FormMessage state={loginState} />
          <SubmitButton pendingText="Entrando…" className="w-full" busy={loginPending}>
            Entrar
          </SubmitButton>
        </form>
      )}

      {tab === "criar" && (
        <form onSubmit={signupSubmit} className="space-y-4">
          <Field label="Como quer ser chamada?" icon={<UserRound size={18} className="text-muted" aria-hidden />}>
            <input name="name" required maxLength={80} autoComplete="given-name" placeholder="Seu nome" className={inputClass} />
          </Field>
          <Field label="E-mail" icon={<Mail size={18} className="text-muted" aria-hidden />}>
            <input name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className={inputClass} />
          </Field>
          <Field label="Senha" hint="Pelo menos 8 caracteres." icon={<Lock size={18} className="text-muted" aria-hidden />}>
            <input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="••••••••" className={inputClass} />
          </Field>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" name="terms" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)]" />
            <span className="text-muted">
              Li e aceito a{" "}
              <Link href="/privacidade" target="_blank" className="font-semibold text-primary-text underline">
                Política de Privacidade e os Termos de Uso
              </Link>
              . Entendo que o Nurse Study é uma ferramenta de estudo.
            </span>
          </label>
          <FormMessage state={signupState} />
          <SubmitButton pendingText="Criando conta…" className="w-full" busy={signupPending}>
            Criar conta
          </SubmitButton>
        </form>
      )}

      {tab === "senha" && (
        <form onSubmit={resetSubmit} className="mt-6 space-y-4">
          <Field label="E-mail da sua conta" icon={<Mail size={18} className="text-muted" aria-hidden />}>
            <input name="email" type="email" required autoComplete="email" placeholder="voce@email.com" className={inputClass} />
          </Field>
          <FormMessage state={resetState} />
          <SubmitButton pendingText="Enviando…" className="w-full" busy={resetPending}>
            Enviar link
          </SubmitButton>
          <button type="button" onClick={() => setTab("entrar")} className={cx(btn.ghost, "w-full")}>
            Voltar para entrar
          </button>
        </form>
      )}

      {tab !== "senha" && (
        <p className="mt-6 text-center text-sm text-muted">
          {tab === "entrar" ? "Ainda não tem conta? " : "Já tem conta? "}
          <button type="button" onClick={() => setTab(tab === "entrar" ? "criar" : "entrar")} className="font-semibold text-primary-text hover:underline">
            {tab === "entrar" ? "Criar conta grátis" : "Entrar"}
          </button>
        </p>
      )}
    </div>
  );
}
