"use client";
/** Cartão principal da picadinha da semana (usado no Início e na aba Picadinha). */
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";
import { DIAS, countdownLabel, doseStatus, fmtDate, fmtDose, fmtTime, localNome } from "@/lib/tratamento";
import { Button, Card } from "./ui";

export function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

export function DoseCard({ onRegister }: { onRegister: () => void }) {
  const { data } = useStore();
  const p = data.profile!;
  const now = useNow();
  const s = doseStatus(p, data.injections, now);
  const name = p.nickname.split(" ")[0];
  const when = (d: Date) => `${DIAS[d.getDay()]}, ${fmtDate(d)} às ${d.toTimeString().slice(0, 5)}`;

  if (s.kind === "hoje") {
    return (
      <Card tone="lilac" className="text-center">
        <div className="pop text-5xl">💉</div>
        <h2 className="mt-2 text-xl font-extrabold text-lilac-strong">Oi, {name}! Hoje é dia da sua picadinha 💜</h2>
        <p className="mt-1 text-ink">
          Dose de <b>{fmtDose(p.current_dose)}</b> · horário combinado {p.injection_time}
        </p>
        <Button big className="mt-4 w-full" onClick={onRegister}>
          Tomei minha picadinha ✅
        </Button>
      </Card>
    );
  }
  if (s.kind === "esquecida") {
    return (
      <Card tone="sun">
        <h2 className="text-lg font-extrabold text-sun-strong">Ficou para trás a picadinha de {fmtDate(s.scheduled, { weekday: "long", day: "numeric" })}? Tudo bem 💛</h2>
        {s.aplicarAgora ? (
          <p className="mt-2">
            Faltam <b>4 dias ou mais</b> para a próxima: aplique <b>assim que puder</b> e siga no seu dia de sempre ({DIAS[p.injection_weekday]}).
          </p>
        ) : (
          <p className="mt-2">
            Faltam <b>menos de 4 dias</b> para a próxima: <b>pule esta dose</b> e aplique normalmente no seu dia, {when(s.next)}. Não dobre a dose, tá?
          </p>
        )}
        <p className="mt-2 text-sm text-muted">Na dúvida, siga a orientação do seu médico 💜</p>
        {s.aplicarAgora && (
          <Button big className="mt-4 w-full" onClick={onRegister}>
            Tomei minha picadinha ✅
          </Button>
        )}
        {!s.aplicarAgora && (
          <Button variant="soft" className="mt-3 w-full" onClick={onRegister}>
            Já tomei, quero registrar
          </Button>
        )}
      </Card>
    );
  }
  if (s.kind === "feita") {
    return (
      <Card tone="mint">
        <div className="flex items-center gap-3">
          <span className="text-4xl">✅</span>
          <div>
            <h2 className="text-lg font-extrabold text-mint-strong">Picadinha da semana feita!</h2>
            <p className="text-sm">
              {fmtDose(s.last.dose_mg)} em {fmtDate(s.last.taken_at, { weekday: "long", day: "numeric" })} às {fmtTime(s.last.taken_at)} · {localNome(s.last.site).toLowerCase()}
            </p>
          </div>
        </div>
        <p className="mt-3 rounded-2xl bg-surface/70 px-3 py-2 text-sm">
          Próxima: <b>{when(s.next)}</b> ({countdownLabel(s.next, now)})
        </p>
      </Card>
    );
  }
  return (
    <Card tone="aqua">
      <h2 className="text-lg font-extrabold text-aqua-strong">Sua primeira picadinha ✨</h2>
      <p className="mt-1">
        Marcada para <b>{when(s.next)}</b> ({countdownLabel(s.next, now)}), dose de {fmtDose(p.current_dose)}.
      </p>
      <Button variant="soft" className="mt-3 w-full" onClick={onRegister}>
        Já tomei, quero registrar
      </Button>
    </Card>
  );
}
