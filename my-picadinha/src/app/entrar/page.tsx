"use client";
/** Entrar / criar conta: e-mail e senha ou Google. Códigos de 6 dígitos para confirmar e trocar senha. */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { Button, Card, Choice, Field, Input, Notice } from "@/components/ui";
import { useStore } from "@/lib/store";
import { googleEnabled, supa } from "@/lib/supabase";

type Mode =
  | "inicio"
  | "entrar"
  | "criar"
  | "esqueci"
  | "codigo-cadastro"
  | "codigo-senha";

function traduz(msg: string): string {
  if (/invalid login/i.test(msg))
    return "E-mail ou senha não conferem. Confere com calma? 💜";
  if (/already registered|already been registered/i.test(msg))
    return "Esse e-mail já tem conta. É só entrar!";
  if (/password.*(6|characters)/i.test(msg))
    return "A senha precisa de pelo menos 6 caracteres.";
  if (/email not confirmed/i.test(msg))
    return "Falta confirmar o e-mail: digite o código que enviamos.";
  if (/rate limit|too many/i.test(msg))
    return "Muitas tentativas seguidas. Espere uns minutinhos e tente de novo.";
  if (/token.*(expired|invalid)|otp/i.test(msg))
    return "Código inválido ou vencido. Peça outro, tá?";
  if (/signups? not allowed|disabled/i.test(msg))
    return "Novos cadastros estão fechados. Peça para quem cuida do app liberar.";
  if (/fetch|network/i.test(msg))
    return "Sem internet agora. Tente quando tiver conexão.";
  return msg;
}

export default function EntrarPage() {
  const { status, demo } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("inicio");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{
    tone: "rose" | "mint";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (status === "ready") router.replace("/");
  }, [status, router]);

  const client = supa();

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({
        tone: "rose",
        text: traduz(e instanceof Error ? e.message : String(e)),
      });
    } finally {
      setBusy(false);
    }
  }

  const submit = () =>
    run(async () => {
      if (!client) return;
      if (mode === "entrar") {
        const { error } = await client.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      } else if (mode === "criar") {
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${location.origin}/` },
        });
        if (error) throw error;
        if (!data.session) {
          setMode("codigo-cadastro");
          setMsg({
            tone: "mint",
            text: "Enviamos um e-mail para você 💌 Digite o código de 6 dígitos (ou toque no link do e-mail).",
          });
        }
      } else if (mode === "esqueci") {
        const { error } = await client.auth.resetPasswordForEmail(email);
        if (error) throw error;
        setMode("codigo-senha");
        setMsg({
          tone: "mint",
          text: "Enviamos um código para o seu e-mail 💌 Digite abaixo com a nova senha.",
        });
      } else if (mode === "codigo-cadastro") {
        const { error } = await client.auth.verifyOtp({
          email,
          token: code.trim(),
          type: "signup",
        });
        if (error) throw error;
      } else if (mode === "codigo-senha") {
        const { error } = await client.auth.verifyOtp({
          email,
          token: code.trim(),
          type: "recovery",
        });
        if (error) throw error;
        const { error: e2 } = await client.auth.updateUser({ password });
        if (e2) throw e2;
      }
    });

  const google = () =>
    run(async () => {
      if ((await googleEnabled()) === false)
        throw new Error(
          "O login com Google ainda não foi ligado no Supabase. Enquanto isso, use “Entrar com e-mail” 💜",
        );
      const { error } = await client!.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${location.origin}/` },
      });
      if (error) throw error;
    });

  const isCode = mode === "codigo-cadastro" || mode === "codigo-senha";

  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5 py-8">
      <div className="flex flex-col items-center gap-2 text-center">
        <Logo size={64} />
        <p className="text-muted">Seu diário carinhoso do tratamento 💜</p>
      </div>

      {demo ? (
        <Card>
          <p className="mb-3">
            O app está em modo demonstração (sem servidor configurado). Tudo
            fica salvo só neste celular.
          </p>
          <Button big className="w-full" onClick={() => router.replace("/")}>
            Começar 💜
          </Button>
        </Card>
      ) : (
        <Card className="space-y-4">
          {mode === "inicio" && (
            <>
              <Button big className="w-full" onClick={google} disabled={busy}>
                <GoogleG />
                {busy ? "Abrindo o Google…" : "Entrar com Google"}
              </Button>
              <p className="text-center text-sm text-muted">
                Um toque só, sem senha. Na primeira vez a conta é criada
                sozinha, e depois o app já abre direto 💜
              </p>
              {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
              <button
                type="button"
                onClick={() => {
                  setMode("entrar");
                  setMsg(null);
                }}
                className="press w-full py-2 text-sm font-bold text-lilac-strong"
              >
                Prefiro entrar com e-mail e senha
              </button>
            </>
          )}
          {mode !== "inicio" && !isCode && mode !== "esqueci" && (
            <Choice
              cols={2}
              value={mode}
              onChange={(v) => {
                setMode(v);
                setMsg(null);
              }}
              options={[
                { value: "entrar" as Mode, label: "Já tenho conta" },
                { value: "criar" as Mode, label: "Criar conta" },
              ]}
            />
          )}
          {mode !== "inicio" && (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              {!isCode && (
                <Field label="E-mail">
                  <Input
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@email.com"
                  />
                </Field>
              )}
              {isCode && (
                <Field label="Código do e-mail">
                  <Input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={code}
                    onChange={(e) =>
                      setCode(e.target.value.replace(/\D/g, "").slice(0, 8))
                    }
                    placeholder="123456"
                    className="text-center text-2xl tracking-[0.4em]"
                  />
                </Field>
              )}
              {(mode === "entrar" ||
                mode === "criar" ||
                mode === "codigo-senha") && (
                <Field
                  label={mode === "codigo-senha" ? "Nova senha" : "Senha"}
                  hint={
                    mode !== "entrar" ? "Pelo menos 6 caracteres" : undefined
                  }
                >
                  <Input
                    type="password"
                    autoComplete={
                      mode === "entrar" ? "current-password" : "new-password"
                    }
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
              )}
              {msg && <Notice tone={msg.tone}>{msg.text}</Notice>}
              <Button type="submit" big className="w-full" disabled={busy}>
                {busy
                  ? "Só um instantinho…"
                  : {
                      entrar: "Entrar",
                      criar: "Criar minha conta",
                      esqueci: "Enviar código",
                      "codigo-cadastro": "Confirmar",
                      "codigo-senha": "Salvar nova senha",
                    }[mode]}
              </Button>
            </form>
          )}

          {(mode === "entrar" || mode === "criar") && (
            <>
              <div className="flex items-center gap-3 text-sm text-muted">
                <span className="h-px flex-1 bg-line" /> ou{" "}
                <span className="h-px flex-1 bg-line" />
              </div>
              <Button
                variant="soft"
                className="w-full"
                onClick={google}
                disabled={busy}
              >
                <GoogleG />
                Entrar com Google
              </Button>
            </>
          )}

          <div className="flex justify-center gap-4 text-sm font-bold text-lilac-strong">
            {mode === "entrar" && (
              <button
                type="button"
                onClick={() => setMode("esqueci")}
                className="press py-2"
              >
                Esqueci a senha
              </button>
            )}
            {(mode === "entrar" || mode === "criar") && (
              <button
                type="button"
                onClick={() => {
                  setMode("inicio");
                  setMsg(null);
                }}
                className="press py-2"
              >
                Voltar
              </button>
            )}
            {mode !== "inicio" && mode !== "entrar" && mode !== "criar" && (
              <button
                type="button"
                onClick={() => setMode("entrar")}
                className="press py-2"
              >
                Voltar
              </button>
            )}
          </div>
        </Card>
      )}

      <p className="text-center text-xs text-muted">
        Somente para maiores de 18 anos. Seus dados de saúde são só seus:
        ninguém mais vê.{" "}
        <a href="/privacidade" className="font-bold underline">
          Privacidade
        </a>
      </p>
    </main>
  );
}

function GoogleG() {
  return (
    <span className="grid h-7 w-7 place-items-center rounded-full bg-white">
      <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
        <path
          fill="#FFC107"
          d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
        />
        <path
          fill="#FF3D00"
          d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
        />
        <path
          fill="#4CAF50"
          d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
        />
        <path
          fill="#1976D2"
          d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
        />
      </svg>
    </span>
  );
}
