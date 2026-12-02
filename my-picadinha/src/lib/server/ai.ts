/**
 * IA QUE OLHA O PRATO (só no servidor; as chaves nunca vão para o celular)
 * Fila: GEMINI_API_KEY → MISTRAL_API_KEY → GROQ_API_KEY. Se uma estiver sem cota
 * ou fora do ar, o app tenta a próxima sozinho.
 */
import "server-only";

type Provider = { id: string; key: string; baseUrl: string; models: string[] };

const clean = (k?: string) => (k ?? "").trim().replace(/^["'\s]+|["'\s]+$/g, "");

export function providers(env: Record<string, string | undefined> = process.env): Provider[] {
  const list: Provider[] = [];
  const g = clean(env.GEMINI_API_KEY);
  const m = clean(env.MISTRAL_API_KEY);
  const q = clean(env.GROQ_API_KEY);
  if (g.length > 10)
    list.push({ id: "gemini", key: g, baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", models: ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"] });
  if (m.length > 10) list.push({ id: "mistral", key: m, baseUrl: "https://api.mistral.ai/v1", models: ["mistral-small-latest", "pixtral-12b-latest"] });
  if (q.length > 10) list.push({ id: "groq", key: q, baseUrl: "https://api.groq.com/openai/v1", models: ["meta-llama/llama-4-scout-17b-16e-instruct"] });
  return list;
}

export const isAiConfigured = () => providers().length > 0;

export class AiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Manda a foto + instruções e devolve o texto (JSON) da primeira IA que responder */
export async function visionJson(system: string, userText: string, imageDataUrl: string): Promise<string> {
  const deadline = Date.now() + 45_000;
  let lastStatus = 500;
  for (const p of providers()) {
    for (const model of p.models) {
      if (Date.now() > deadline - 3000) break;
      const body: Record<string, unknown> = {
        model,
        temperature: 0.4,
        max_tokens: p.id === "gemini" ? 3000 : 900,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          {
            role: "user",
            content: [
              { type: "text", text: userText },
              { type: "image_url", image_url: { url: imageDataUrl } },
            ],
          },
        ],
      };
      if (p.id === "gemini") body.reasoning_effort = "low";
      const call = () =>
        fetch(`${p.baseUrl}/chat/completions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${p.key}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(Math.max(3000, Math.min(30_000, deadline - Date.now()))),
        }).catch(() => new Response(null, { status: 504 }));
      let res = await call();
      if (res.status === 400 && "reasoning_effort" in body) {
        delete body.reasoning_effort;
        res = await call();
      }
      if (res.status === 400 && "response_format" in body) {
        delete body.response_format;
        res = await call();
      }
      if (res.ok) {
        const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        const text = data.choices?.[0]?.message?.content ?? "";
        if (text.trim()) return text;
      }
      lastStatus = res.status;
      if (res.status === 401 || res.status === 403) break; // chave recusada: pula para a próxima IA
    }
  }
  if (lastStatus === 429) throw new AiError("A IA está no limite de uso agora. Tente de novo daqui a pouquinho 💜", 429);
  throw new AiError("A IA não conseguiu olhar seu prato agora. Tente de novo em instantes 💜", lastStatus);
}

export const PRATO_SYSTEM = `Você é a "amiga nutri" do app My Picadinha, usado por mulheres brasileiras adultas que fazem tratamento com tirzepatida (Mounjaro), receitado por médico.
Analise a FOTO do prato e responda SOMENTE com um JSON válido, em português do Brasil, com estas chaves:
{
 "itens": "o que você identificou, em lista curta (ex.: arroz, feijão, frango grelhado, salada de alface e tomate)",
 "porcao": "estimativa da porção (ex.: prato médio, cerca de 350 g)",
 "proteina_g": número, "calorias": número, "carboidratos_g": número, "gorduras_g": número, "fibras_g": número,
 "nota": número de 0 a 10,
 "elogio": "uma frase carinhosa destacando o que está bom no prato",
 "dicas": ["1 a 3 dicas curtas e gentis para quem usa tirzepatida"]
}
Critérios da nota, pensando em quem usa tirzepatida:
- Proteína é prioridade (ideal 25 a 35 g nas refeições principais; nos lanches, pelo menos 10 g).
- Porções menores combinam com a fome reduzida; prato muito grande pode causar enjoo.
- Verduras, legumes e fibras ajudam o intestino (que costuma ficar preso).
- Frituras, muita gordura, doces e ultraprocessados pioram enjoo e refluxo: diminuem a nota.
- Se a pessoa cuida de diabetes, observe a quantidade de carboidrato e prefira os integrais.
Regras de tom: fale como uma amiga carinhosa, NUNCA culpe, julgue ou fale de "erro"; nada de dieta restritiva ou números de calorias como meta.
Os números são estimativas aproximadas pela foto. Não dê diagnóstico nem mude remédio.
Se a foto não mostrar comida, responda {"itens": ""}.`;
