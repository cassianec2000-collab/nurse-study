"use client";
/** Primeiro cadastro, em 3 passinhos. */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Splash } from "@/components/app-shell";
import { PenIcon } from "@/components/logo";
import { ProfileFields, profileProblems } from "@/components/profile-form";
import { Button, Notice } from "@/components/ui";
import { defaultProfile, newId, useStore } from "@/lib/store";
import { isoDate } from "@/lib/tratamento";
import type { Profile } from "@/lib/types";

const STEPS = ["voce", "tratamento", "picadinha"] as const;

export default function BoasVindas() {
  const store = useStore();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [p, setP] = useState<Profile | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    if (store.status === "signed-out") router.replace("/entrar");
    if (store.status === "ready" && store.loaded && store.data.profile?.nickname) router.replace("/");
  }, [store.status, store.loaded, store.data.profile, router]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- começa com valores padrão quando sabemos quem é
    if (store.userId && !p) setP({ ...defaultProfile(store.userId), ...(store.data.profile ?? {}) });
  }, [store.userId, store.data.profile, p]);

  if (store.status !== "ready" || !p) return <Splash />;

  const next = () => {
    const probs = profileProblems(p, STEPS[step]);
    setProblems(probs);
    if (probs.length) return;
    if (step < STEPS.length - 1) {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
      return;
    }
    store.saveProfile(p);
    if (p.start_weight) {
      store.upsert("weights", { id: newId(), user_id: store.userId, date: p.start_date ?? isoDate(), weight_kg: p.start_weight, waist_cm: null, hip_cm: null, notes: "Peso inicial" });
    }
    router.replace("/");
  };

  return (
    <main className="safe-top mx-auto min-h-dvh max-w-lg px-4 pb-10">
      <div className="flex flex-col items-center gap-2 pb-4 pt-6 text-center">
        <PenIcon size={64} />
        <h1 className="text-2xl font-extrabold">{step === 0 ? "Oi, linda! Que bom te ver aqui 💜" : step === 1 ? "Agora, sobre o tratamento" : "Quase lá! ✨"}</h1>
        <p className="text-muted">Passo {step + 1} de 3 · você pode mudar tudo depois</p>
        <div className="mt-1 flex gap-2">
          {STEPS.map((s, i) => (
            <span key={s} className={`h-2 w-10 rounded-full ${i <= step ? "bg-aqua" : "bg-line"}`} />
          ))}
        </div>
      </div>
      <ProfileFields value={p} onChange={setP} groups={[STEPS[step]]} />
      {problems.length > 0 && (
        <div className="mt-3">
          <Notice tone="rose">{problems.join(" ")}</Notice>
        </div>
      )}
      <div className="mt-5 flex gap-3">
        {step > 0 && (
          <Button variant="soft" big onClick={() => setStep(step - 1)}>
            Voltar
          </Button>
        )}
        <Button big className="flex-1" onClick={next}>
          {step < 2 ? "Continuar" : "Começar minha jornada 💜"}
        </Button>
      </div>
    </main>
  );
}
