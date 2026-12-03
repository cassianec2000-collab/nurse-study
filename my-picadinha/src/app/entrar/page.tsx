"use client";
/** Entrar / criar conta com e-mail e senha. Códigos de 6 dígitos para confirmar e trocar senha. */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { Button, Card, Choice, Field, Input, Notice } from "@/components/ui";
import { useStore } from "@/lib/store";
import { supa } from "@/lib/supabase";

type Mode =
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
  const [mode, setMode] = useState<Mode>("entrar");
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
          {!isCode && mode !== "esqueci" && (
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
          {(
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
            {mode !== "entrar" && mode !== "criar" && (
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
