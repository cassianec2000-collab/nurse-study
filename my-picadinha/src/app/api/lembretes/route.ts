/**
 * GET /api/lembretes → chamado a cada 15 minutos pelo agendador do Supabase (supabase/lembretes.sql).
 * Confere cada amiga e manda a notificação no celular quando é hora.
 */
import { NextResponse } from "next/server";
import webpush from "web-push";
import { admin } from "@/lib/server/supabase-admin";
import { dueReminders } from "@/lib/lembretes";
import type { Profile } from "@/lib/types";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const db = admin();
  if (!db || !pub || !priv) return NextResponse.json({ error: "faltam chaves (SUPABASE_SECRET_KEY / VAPID)" }, { status: 500 });
  webpush.setVapidDetails(process.env.NEXT_PUBLIC_SITE_URL || "https://my-picadinha.app", pub, priv);

  const { data: subs } = await db.from("push_subscriptions").select("endpoint, user_id, p256dh, auth");
  const users = [...new Set((subs ?? []).map((s) => s.user_id as string))];
  let sent = 0;

  for (const userId of users) {
    const { data: profile } = await db.from("profiles").select("*").eq("id", userId).maybeSingle<Profile>();
    if (!profile) continue;
    const [{ data: inj }, { data: photo }] = await Promise.all([
      db.from("injections").select("taken_at").eq("user_id", userId).order("taken_at", { ascending: false }).limit(1).maybeSingle(),
      db.from("photos").select("taken_on").eq("user_id", userId).order("taken_on", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const due = dueReminders(profile, (inj?.taken_at as string) ?? null, (photo?.taken_on as string) ?? null);

    for (const r of due) {
      // registra antes de enviar: se já existe, este lembrete já foi
      const { error } = await db.from("reminder_log").insert({ user_id: userId, kind: r.kind, ref: r.ref });
      if (error) continue;
      const payload = JSON.stringify({ title: r.title, body: r.body, url: r.url, tag: r.kind });
      for (const s of (subs ?? []).filter((x) => x.user_id === userId)) {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 6 * 3600 });
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint); // celular desinscrito
        }
      }
    }
  }
  return NextResponse.json({ ok: true, users: users.length, sent });
}
