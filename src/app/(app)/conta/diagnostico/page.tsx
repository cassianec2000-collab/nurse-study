/**
 * DIAGNÓSTICO: testa sozinho tudo o que o app precisa e diz o que fazer quando algo falta.
 * Só lê (não grava nada no banco). Mostra apenas ✅/❌, nunca as chaves.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CircleCheck, CircleX, Stethoscope, TriangleAlert } from "lucide-react";
import { Card, PageHeader, btn, cx } from "@/components/ui";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AI, PROVIDERS, isAiConfigured, aiProviderName } from "@/lib/ai/config";
import { isTtsConfigured } from "@/lib/ai/tts";
import { chatCompletion, lastModelUsed } from "@/lib/ai/client";
import { scriptForTable } from "@/lib/db-errors";

export const metadata: Metadata = { title: "Diagnóstico" };
export const maxDuration = 60;

type Check = { label: string; status: "ok" | "erro" | "aviso"; fix?: string };

const TABLES = [
  "profiles",
  "study_sessions",
  "exams",
  "diary_entries",
  "materials",
  "ai_usage",
  "tutor_mistakes",
  "exam_tasks",
  "question_attempts",
  "flashcards",
  "study_notes",
  "career_goals",
  "wellbeing_checkins",
];

async function runChecks(testAi: boolean): Promise<Check[]> {
  const checks: Check[] = [];
  if (!isSupabaseConfigured()) {
    return [{ label: "Conexão com o Supabase", status: "erro", fix: "Na Vercel, confira NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY e reimplante." }];
  }
  checks.push({ label: "Conexão com o Supabase configurada", status: "ok" });

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (!auth.user) {
    checks.push({ label: "Login", status: "erro", fix: authError?.message ? `Saia e entre de novo. (${authError.message})` : "Saia e entre de novo." });
    return checks;
  }
  checks.push({ label: "Você está logada", status: "ok" });

  // ---- Velocidade: onde o app roda e quanto o banco demora ----
  const region = process.env.VERCEL_REGION ?? "local";
  const REGION_NAMES: Record<string, string> = { gru1: "São Paulo", iad1: "Washington (EUA)", sfo1: "São Francisco (EUA)", cle1: "Cleveland (EUA)", fra1: "Frankfurt" };
  checks.push({
    label: `Servidor do app: ${REGION_NAMES[region] ?? region} (${region})`,
    status: region === "gru1" || region === "local" ? "ok" : "aviso",
    fix: region === "gru1" || region === "local" ? undefined : "Na Vercel: Configurações → Funções → Região: escolha a mesma região do Supabase (São Paulo = gru1) e reimplante.",
  });
  const times: number[] = [];
  for (let i = 0; i < 3; i++) {
    const t0 = Date.now();
    await supabase.from("profiles").select("id").eq("id", auth.user.id).maybeSingle();
    times.push(Date.now() - t0);
  }
  const dbMs = times.sort((a, b) => a - b)[1];
  checks.push({
    label: `Tempo de cada consulta ao banco: ${dbMs} ms`,
    status: dbMs < 80 ? "ok" : dbMs < 200 ? "aviso" : "erro",
    fix:
      dbMs < 80
        ? undefined
        : "O app e o banco estão longe um do outro. Confira a região do Supabase (Configurações do projeto → Geral) e deixe a Vercel na mesma região.",
  });

  // Tabelas (cada script cria algumas)
  const missingScripts = new Set<string>();
  const firstError: Record<string, string> = {};
  for (const t of TABLES) {
    const { error } = await supabase.from(t).select("*", { count: "exact", head: true });
    if (error) {
      const s = scriptForTable(t);
      missingScripts.add(s);
      firstError[s] ??= `${t}: ${error.message}`.slice(0, 160);
    }
  }
  // Funções
  const tts = await supabase.rpc("use_tts", { p_day: "2026-01-01", p_chars: 0, p_limit: 1 });
  if (tts.error && /could not find|does not exist|schema cache/i.test(tts.error.message)) missingScripts.add("0004");
  const ai = await supabase.rpc("use_ai", { p_day: "2026-01-01", p_messages: 9, p_audio_seconds: 0, p_message_limit: 1, p_audio_limit: 1 });
  if (ai.error && /could not find|does not exist|schema cache/i.test(ai.error.message)) missingScripts.add("0003");

  for (const s of ["0001", "0002", "0003", "0004", "0005"]) {
    checks.push(
      missingScripts.has(s)
        ? {
            label: `Script ${s} do banco`,
            status: "erro",
            fix: `Rode o script TUDO_EM_UM.sql no Supabase (Editor SQL → Nova consulta → colar tudo → Executar).${firstError[s] ? ` Detalhe: ${firstError[s]}` : ""}`,
          }
        : { label: `Script ${s} do banco`, status: "ok" },
    );
  }

  // Perfil
  const { data: profile } = await supabase.from("profiles").select("full_name, semester").eq("id", auth.user.id).maybeSingle();
  checks.push(
    profile
      ? { label: "Seu perfil existe", status: "ok" }
      : { label: "Seu perfil existe", status: "erro", fix: "Rode o script TUDO_EM_UM.sql no Supabase (ele cria o perfil que faltou)." },
  );

  // Pasta de arquivos
  const { error: bucketError } = await supabase.storage.from("materiais").list(auth.user.id, { limit: 1 });
  checks.push(
    bucketError
      ? { label: "Pasta de arquivos (materiais)", status: "erro", fix: `Rode o script 0002 no Supabase. (${bucketError.message})` }
      : { label: "Pasta de arquivos (materiais)", status: "ok" },
  );

  // IA
  if (!isAiConfigured()) {
    checks.push({ label: "IA (tutor, questões, resumos)", status: "erro", fix: "Na Vercel, adicione GEMINI_API_KEY e/ou MISTRAL_API_KEY e reimplante." });
  } else {
    checks.push({
      label: `Fila de IAs: ${PROVIDERS.map((p) => p.name).join(" → ")}`,
      status: PROVIDERS.length > 1 ? "ok" : "aviso",
      fix: PROVIDERS.length > 1 ? "Se a primeira ficar sem cota, o app usa a próxima sozinho." : "Só uma IA configurada: se a cota dela acabar, o tutor para até o dia seguinte. Dica: adicione MISTRAL_API_KEY como reserva.",
    });
  }
  if (!isAiConfigured()) {
    // já avisado acima
  } else if (!testAi) {
    checks.push({
      label: `IA configurada (${aiProviderName()})`,
      status: "ok",
      fix: "Para conferir se ela está respondendo, toque em “Testar a IA” abaixo (gasta 1 pergunta da cota).",
    });
  } else {
    try {
      const t0 = Date.now();
      const raw = await chatCompletion('Responda apenas com o JSON {"ok": true}.', [{ role: "user", content: "teste" }], { maxTokens: 30 });
      const secs = ((Date.now() - t0) / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
      checks.push({
        label: `IA respondendo (${aiProviderName()}) em ${secs} s`,
        status: raw ? "ok" : "aviso",
        fix: raw ? `Modelo: ${lastModelUsed() ?? AI.model}` : "A IA respondeu vazio. Tente de novo em 1 minuto.",
      });
    } catch (e) {
      checks.push({
        label: `IA (${aiProviderName()})`,
        status: "erro",
        fix: `${(e as Error).message} Se o problema for a chave, confira na Vercel se ela está completa e sem espaços.`,
      });
    }
  }

  checks.push(
    isTtsConfigured()
      ? { label: "Voz natural do Google", status: "ok" }
      : { label: "Voz natural do Google", status: "aviso", fix: "Opcional: sem TTS_API_KEY, o tutor usa a voz do celular." },
  );
  checks.push(
    process.env.NEXT_PUBLIC_SITE_URL
      ? { label: "Link do app configurado", status: "ok" }
      : { label: "Link do app configurado", status: "aviso", fix: "Na Vercel, adicione NEXT_PUBLIC_SITE_URL com o link do app." },
  );
  return checks;
}

export default async function DiagnosticoPage({ searchParams }: PageProps<"/conta/diagnostico">) {
  const params = await searchParams;
  const testAi = params.testar === "ia";
  const checks = await runChecks(testAi);
  const errors = checks.filter((c) => c.status === "erro").length;
  return (
    <div className="rise">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
        <ArrowLeft size={16} aria-hidden /> Minha conta
      </Link>
      <PageHeader icon={Stethoscope} tone="teal" title="Diagnóstico" subtitle="Eu testo tudo o que o app precisa para funcionar." />
      <Card className={cx("mb-4", errors ? "bg-pink/60" : "bg-teal/60")}>
        <p className="font-display text-xl font-semibold">{errors ? `${errors} ${errors === 1 ? "item precisa" : "itens precisam"} de atenção` : "Tudo funcionando! 🎉"}</p>
        <p className="text-sm text-muted">Resolva os itens com ❌ de cima para baixo e depois atualize esta página.</p>
      </Card>
      <ul className="space-y-2">
        {checks.map((c) => (
          <li key={c.label} className="flex gap-3 rounded-2xl border border-line bg-surface p-4">
            {c.status === "ok" ? (
              <CircleCheck size={22} className="shrink-0 text-teal-strong" aria-label="OK" />
            ) : c.status === "erro" ? (
              <CircleX size={22} className="shrink-0 text-pink-strong" aria-label="Problema" />
            ) : (
              <TriangleAlert size={22} className="shrink-0 text-amber-strong" aria-label="Aviso" />
            )}
            <span>
              <span className="block font-semibold">{c.label}</span>
              {c.fix && <span className="block text-sm text-muted">{c.fix}</span>}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/conta/diagnostico?testar=ia" className={btn.primary}>
          Testar a IA
        </Link>
        <Link href="/conta/diagnostico" className={btn.ghost}>
          Atualizar
        </Link>
      </div>
    </div>
  );
}
