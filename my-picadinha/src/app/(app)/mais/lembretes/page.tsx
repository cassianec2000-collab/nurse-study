"use client";
import { useEffect, useState } from "react";
import { Back } from "@/components/back";
import { Button, Card, Choice, Notice, PageTitle, toast } from "@/components/ui";
import { disablePush, enablePush, isStandalone, pushState, testNotification, type PushState } from "@/lib/push";
import { useStore } from "@/lib/store";
import { DIAS, fmtDose } from "@/lib/tratamento";

export default function Lembretes() {
  const store = useStore();
  const p = store.data.profile!;
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [installed, setInstalled] = useState(true);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    void pushState().then(setState);
    setInstalled(isStandalone()); // eslint-disable-line react-hooks/set-state-in-effect -- só o navegador sabe
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
  }, []);

  const toggle = async () => {
    setBusy(true);
    try {
      const s = state === "ligado" ? await disablePush() : await enablePush();
      setState(s);
      if (s === "ligado") toast("Lembretes ligados! 🔔💜");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Não deu agora 😕");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="🔔" title="Lembretes" subtitle="Para nunca esquecer da picadinha" />

      {!installed && (
        <Card tone="lilac" className="space-y-2">
          <h2 className="font-extrabold text-lilac-strong">📲 Instale o app na tela inicial</h2>
          {ios ? (
            <ol className="list-inside list-decimal space-y-1 text-sm">
              <li>
                Abra este link no <b>Safari</b>
              </li>
              <li>
                Toque em <b>Compartilhar</b> (o quadradinho com a setinha ⬆️)
              </li>
              <li>
                Escolha <b>Adicionar à Tela de Início</b>
              </li>
              <li>Abra o My Picadinha pelo ícone e volte aqui para ligar os lembretes</li>
            </ol>
          ) : (
            <p className="text-sm">
              No Chrome, toque nos <b>três pontinhos ⋮</b> e depois em <b>Instalar app</b> (ou &quot;Adicionar à tela inicial&quot;).
            </p>
          )}
          {ios && <p className="text-xs text-muted">No iPhone, as notificações só funcionam com o app instalado (iOS 16.4 ou mais novo).</p>}
        </Card>
      )}

      <Card className="space-y-3">
        <h2 className="text-lg font-extrabold">Notificações neste celular</h2>
        <p className="text-sm">
          Toda <b>{DIAS[p.injection_weekday]}</b> às <b>{p.injection_time}</b>: “Hoje é dia da sua picadinha de {fmtDose(p.current_dose)} 💉💜”. Se não registrar, mando outro lembrete {p.second_reminder_hours} h depois.
        </p>
        {state === "sem-servidor" && <Notice tone="sun">{store.demo ? "No modo demonstração não há servidor para mandar lembretes." : "Falta configurar as chaves de notificação (VAPID) no servidor. Veja o manual."}</Notice>}
        {state === "precisa-instalar" && <Notice tone="sun">Instale o app na tela inicial para receber notificações 💜</Notice>}
        {state === "indisponivel" && <Notice tone="sun">Este navegador não recebe notificações. Tente pelo Chrome (Android) ou pelo app instalado (iPhone).</Notice>}
        {state === "bloqueado" && <Notice tone="rose">As notificações foram bloqueadas. Libere em Ajustes do celular → Notificações → My Picadinha (ou nas configurações do site, no Chrome).</Notice>}
        {(state === "ligado" || state === "desligado") && (
          <Button big className="w-full" variant={state === "ligado" ? "soft" : "aqua"} onClick={toggle} disabled={busy}>
            {busy ? "Um instantinho…" : state === "ligado" ? "🔕 Desligar lembretes" : "🔔 Ligar lembretes"}
          </Button>
        )}
        {state === "ligado" && (
          <Button variant="ghost" className="w-full" onClick={() => void testNotification()}>
            Mandar uma notificação de teste
          </Button>
        )}
      </Card>

      <Card className="space-y-3">
        <h2 className="font-extrabold">Segundo lembrete</h2>
        <Choice
          cols={4}
          value={p.second_reminder_hours}
          onChange={(v) => store.saveProfile({ second_reminder_hours: v })}
          options={[1, 2, 3, 6].map((h) => ({ value: h, label: `${h} h depois` }))}
        />
        <h2 className="pt-2 font-extrabold">Foto de progresso</h2>
        <Choice
          value={p.photo_reminder_weeks}
          onChange={(v) => store.saveProfile({ photo_reminder_weeks: v })}
          options={[
            { value: 0, label: "Desligado" },
            { value: 2, label: "A cada 2 sem." },
            { value: 4, label: "A cada 4 sem." },
          ]}
        />
        <p className="text-xs text-muted">Fuso horário: {p.timezone}</p>
      </Card>
    </div>
  );
}
