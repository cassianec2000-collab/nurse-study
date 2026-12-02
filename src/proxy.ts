import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy-session";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Não roda para arquivos estáticos (imagens, ícones, manifesto)
  matcher: ["/((?!_next/static|_next/image|icons/|ocr/|favicon.ico|icon.png|apple-icon.png|manifest.webmanifest|sw.js|offline.html).*)"],
};
