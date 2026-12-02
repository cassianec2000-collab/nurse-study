/**
 * Abre o arquivo original com um link temporário (vale 5 minutos).
 * Só funciona para a dona do material (regras RLS do banco e do armazenamento).
 */
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function GET(request: NextRequest, { params }: RouteContext<"/materiais/[id]/arquivo">) {
  const { id } = await params;
  if (!isSupabaseConfigured()) return NextResponse.redirect(new URL(`/materiais/${id}`, request.url));
  const supabase = await createClient();
  const { data } = await supabase.from("materials").select("storage_path").eq("id", id).maybeSingle();
  if (!data) return NextResponse.redirect(new URL("/materiais", request.url));
  const signed = await supabase.storage.from("materiais").createSignedUrl(data.storage_path, 300);
  if (signed.error || !signed.data) return NextResponse.redirect(new URL(`/materiais/${id}`, request.url));
  return NextResponse.redirect(signed.data.signedUrl);
}
