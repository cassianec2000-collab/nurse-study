/**
 * POST /api/conta/apagar → apaga a conta da amiga e TUDO dela:
 * fotos guardadas, picadinhas, pesos, pratos, exames e lembretes.
 */
import { NextResponse } from "next/server";
import { admin, userFromRequest } from "@/lib/server/supabase-admin";

export async function POST(req: Request) {
  const user = await userFromRequest(req);
  if (!user) return NextResponse.json({ error: "Entre na sua conta de novo e tente outra vez." }, { status: 401 });
  const db = admin();
  if (!db) return NextResponse.json({ error: "Falta configurar a chave secreta do Supabase na Vercel (SUPABASE_SECRET_KEY)." }, { status: 500 });

  // 1) fotos (todas ficam na pasta com o id dela)
  const bucket = db.storage.from("fotos");
  const walk = async (prefix: string): Promise<string[]> => {
    const { data } = await bucket.list(prefix, { limit: 1000 });
    const out: string[] = [];
    for (const f of data ?? []) {
      const path = `${prefix}/${f.name}`;
      if (f.id) out.push(path);
      else out.push(...(await walk(path))); // subpasta
    }
    return out;
  };
  const files = await walk(user.id);
  for (let i = 0; i < files.length; i += 100) {
    const { error } = await bucket.remove(files.slice(i, i + 100));
    if (error) return NextResponse.json({ error: "Não deu para apagar as fotos agora. Tente de novo." }, { status: 500 });
  }

  // 2) a conta (as tabelas apagam junto, por "on delete cascade")
  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: "Não deu para apagar a conta agora. Tente de novo." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
