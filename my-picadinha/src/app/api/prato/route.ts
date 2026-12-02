/**
 * POST /api/prato  → a IA avalia a foto do prato.
 * Corpo: { image: "data:image/jpeg;base64,...", meal: "almoco", note?: "...", objective?: "diabetes" }
 * A foto é usada só para esta análise: o servidor não guarda nada.
 */
import { NextResponse } from "next/server";
import { AiError, PRATO_SYSTEM, isAiConfigured, visionJson } from "@/lib/server/ai";
import { supabaseConfigured, userFromRequest } from "@/lib/server/supabase-admin";
import { parsePlateAnalysis, refeicaoNome } from "@/lib/prato";
import type { PlateAnalysis } from "@/lib/types";

export const maxDuration = 60;

const DAILY_LIMIT = Number(process.env.AI_DAILY_PLATES ?? 30);
const usage = new Map<string, { day: string; n: number }>();

const DEMO: PlateAnalysis = {
  itens: "arroz, feijão, frango grelhado, salada de alface e tomate",
  porcao: "prato médio, cerca de 350 g",
  proteina_g: 32,
  calorias: 520,
  carboidratos_g: 55,
  gorduras_g: 14,
  fibras_g: 9,
  nota: 8.5,
  selo: "campeao",
  elogio: "Que prato lindo e equilibrado! Tem proteína boa e salada colorida 💚",
  dicas: ["Comece pelo frango e pela salada: a saciedade vem mais rápido.", "Se bater enjoo, reduza um pouquinho o arroz."],
  demo: true,
};

export async function POST(req: Request) {
  let userId = "demo";
  if (supabaseConfigured()) {
    const user = await userFromRequest(req);
    if (!user) return NextResponse.json({ error: "Entre na sua conta para usar a IA." }, { status: 401 });
    userId = user.id;
  }

  const body = (await req.json().catch(() => null)) as { image?: string; meal?: string; note?: string; objective?: string } | null;
  const image = body?.image ?? "";
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(image) || image.length > 4_000_000) {
    return NextResponse.json({ error: "Não consegui abrir essa foto. Tenta outra? 📸" }, { status: 400 });
  }

  if (!isAiConfigured()) return NextResponse.json({ analysis: DEMO });

  const day = new Date().toISOString().slice(0, 10);
  const u = usage.get(userId);
  const n = u?.day === day ? u.n : 0;
  if (n >= DAILY_LIMIT) return NextResponse.json({ error: "Você já usou todas as avaliações de hoje. Amanhã tem mais 💜" }, { status: 429 });
  usage.set(userId, { day, n: n + 1 });

  const contexto = [
    `Refeição: ${refeicaoNome(body?.meal ?? "")}.`,
    body?.objective === "diabetes" || body?.objective === "ambos" ? "Ela também cuida de diabetes tipo 2." : "",
    body?.note ? `Anotação dela: "${String(body.note).slice(0, 300)}".` : "",
  ]
    .filter(Boolean)
    .join(" ");

  try {
    const raw = await visionJson(PRATO_SYSTEM, `${contexto}\nAvalie o prato da foto.`, image);
    return NextResponse.json({ analysis: parsePlateAnalysis(raw) });
  } catch (e) {
    usage.set(userId, { day, n }); // falhou: não conta
    const status = e instanceof AiError ? e.status : 422;
    const msg = e instanceof Error ? e.message : "A IA não respondeu agora.";
    return NextResponse.json({ error: msg }, { status: status >= 400 ? status : 500 });
  }
}
