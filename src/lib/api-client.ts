/**
 * Lê a resposta das rotas /api do app, com mensagens claras quando algo dá errado
 * (ex.: a Vercel cortou uma resposta que demorou demais).
 */
export async function readApi<T = Record<string, unknown>>(res: Response): Promise<T & { error?: string }> {
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (data) return data;
  if (res.status === 504 || res.status === 502) return { error: "A IA demorou demais para responder. Tente de novo em instantes." } as T & { error?: string };
  if (res.status === 401 || res.redirected) return { error: "Sua sessão expirou. Saia e entre de novo." } as T & { error?: string };
  return { error: `Algo deu errado (código ${res.status}). Tente de novo.` } as T & { error?: string };
}
