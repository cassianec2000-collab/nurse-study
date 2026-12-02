/**
 * Busca os trechos dos materiais da estudante (protegido pelas regras RLS do banco).
 */
import "server-only";
import { chunkText, selectChunks, type Chunk } from "./context";
import type { createClient } from "../supabase/server";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export async function loadContext(
  supabase: Supabase,
  opts: { materialId?: string | null; discipline?: string | null; query: string; maxChars?: number },
): Promise<{ chunks: Chunk[]; label: string | null; materialTitle: string | null }> {
  const max = opts.maxChars ?? 5000;
  if (opts.materialId && /^[0-9a-f-]{36}$/i.test(opts.materialId)) {
    const { data } = await supabase.from("materials").select("title, text_content").eq("id", opts.materialId).maybeSingle();
    if (data) return { chunks: selectChunks(chunkText(data.text_content, data.title), opts.query || data.title, max), label: data.title, materialTitle: data.title };
  }
  if (opts.discipline) {
    const { data } = await supabase
      .from("materials")
      .select("title, text_content")
      .eq("discipline", opts.discipline)
      .gt("text_chars", 0)
      .order("created_at", { ascending: false })
      .limit(10);
    if (data?.length) {
      return {
        chunks: selectChunks(data.flatMap((m) => chunkText(m.text_content, m.title)), opts.query || opts.discipline, max),
        label: `${opts.discipline} (seus materiais)`,
        materialTitle: null,
      };
    }
  }
  return { chunks: [], label: null, materialTitle: null };
}
