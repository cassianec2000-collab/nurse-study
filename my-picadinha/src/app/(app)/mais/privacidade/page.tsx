"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Back } from "@/components/back";
import { PinPad } from "@/components/photo-lock";
import { Card, Notice, PageTitle, Sheet, Toggle, toast } from "@/components/ui";
import { useStore } from "@/lib/store";
import { biometricEnabled, biometricSupported, enableBiometric, lockEnabled, removeLock, setPin } from "@/lib/trava";

export default function Privacidade() {
  const store = useStore();
  const p = store.data.profile!;
  const uid = store.userId;
  const [hasPin, setHasPin] = useState(false);
  const [hasBio, setHasBio] = useState(false);
  const [canBio, setCanBio] = useState(false);
  const [creating, setCreating] = useState<null | { first?: string }>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setHasPin(lockEnabled(uid)); // eslint-disable-line react-hooks/set-state-in-effect -- a trava mora no navegador
    setHasBio(biometricEnabled(uid));
    if (biometricSupported()) void PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(setCanBio).catch(() => {});
  }, [uid]);

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="🔒" title="Privacidade e segurança" />

      <Card className="space-y-2">
        <h2 className="text-lg font-extrabold">Trava da aba Fotos</h2>
        <p className="text-sm text-muted">Pede um PIN (ou Face ID / digital) para abrir suas fotos neste celular. Ela fecha sozinha depois de alguns minutos.</p>
        <Toggle
          checked={hasPin}
          label="PIN de 4 números"
          onChange={(on) => {
            if (on) setCreating({});
            else if (confirm("Desligar a trava das fotos?")) {
              removeLock(uid);
              setHasPin(false);
              setHasBio(false);
            }
          }}
        />
        {hasPin && canBio && (
          <Toggle
            checked={hasBio}
            label="Face ID / digital"
            hint="Usa a biometria do próprio celular"
            onChange={async (on) => {
              if (!on) {
                localStorage.removeItem(`mp:trava:bio:${uid}`);
                setHasBio(false);
                return;
              }
              const ok = await enableBiometric(uid, p.nickname).catch(() => false);
              setHasBio(ok);
              toast(ok ? "Face ID / digital ligado 🔒" : "Não deu para ligar a biometria aqui");
            }}
          />
        )}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-extrabold">Fotos</h2>
        <Toggle checked={p.blur_faces} onChange={(v) => store.saveProfile({ blur_faces: v })} label="Borrar o rosto automaticamente" hint="Nas fotos de frente e de lado. O rosto é borrado no celular, antes de salvar." />
        <Toggle checked={p.watermark} onChange={(v) => store.saveProfile({ watermark: v })} label="Marca d'água nas comparações" hint="“My Picadinha” na imagem que você salva" />
      </Card>

      <Notice tone="aqua">
        🔐 Suas fotos e dados de saúde ficam numa área privada: só a sua conta tem acesso. Nada é vendido, compartilhado ou usado para anúncios. As fotos dos pratos são enviadas à IA só para a avaliação, sem o seu nome.{" "}
        <Link href="/privacidade" className="underline">
          Política completa
        </Link>
      </Notice>

      <Sheet open={!!creating} onClose={() => setCreating(null)} title="Criar PIN">
        {creating && (
          <PinPad
            key={creating.first ? "2" : "1"}
            title={creating.first ? "Digite de novo para confirmar" : "Escolha um PIN de 4 números"}
            error={error}
            onDone={async (pin) => {
              if (!creating.first) {
                setError(null);
                setCreating({ first: pin });
              } else if (pin === creating.first) {
                await setPin(uid, pin);
                setHasPin(true);
                setCreating(null);
                setError(null);
                toast("PIN criado 🔒");
              } else {
                setError("Os PINs não batem. Vamos de novo?");
                setCreating({});
              }
            }}
          />
        )}
      </Sheet>
    </div>
  );
}
