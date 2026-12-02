/**
 * Endereço e chave PÚBLICA do Supabase (vêm do arquivo .env.local ou da Vercel).
 * A chave pública pode aparecer no navegador: quem protege os dados são as
 * regras de segurança (RLS) criadas no banco. A chave secreta NUNCA entra aqui.
 *
 * Se não estiverem configuradas, o app roda em "modo demonstração" com dados de exemplo.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return SUPABASE_URL.startsWith("https://") && SUPABASE_KEY.length > 20;
}
