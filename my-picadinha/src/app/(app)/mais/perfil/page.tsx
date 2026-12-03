"use client";
import { useState } from "react";
import { Back } from "@/components/back";
import { PickImage } from "@/components/camera";
import { Photo } from "@/components/fotos/photo";
import { PenIcon } from "@/components/logo";
import { ProfileFields, profileProblems } from "@/components/profile-form";
import { Button, Card, Input, Notice, PageTitle, Sheet, toast } from "@/components/ui";
import { shrink } from "@/lib/imagem";
import { useStore } from "@/lib/store";
import type { Profile } from "@/lib/types";

export default function Perfil() {
  const store = useStore();
  const [p, setP] = useState<Profile>(store.data.profile!);
  const [problems, setProblems] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const save = () => {
    const probs = profileProblems(p);
    setProblems(probs);
    if (probs.length) return;
    store.saveProfile(p);
    toast("Perfil salvo 💜");
  };

  const setAvatar = async (f: File) => {
    const path = `${store.userId}/perfil/avatar-${Date.now()}.jpg`;
    await store.saveFile(path, await shrink(f, 512, 0.85));
    if (p.avatar_path) store.removeFile(p.avatar_path);
    setP({ ...p, avatar_path: path });
    store.saveProfile({ avatar_path: path });
  };

  return (
    <div className="space-y-4">
      <Back />
      <PageTitle emoji="🌸" title="Meu perfil" subtitle={store.demo ? "Modo demonstração" : store.email} />
      <Card className="flex items-center gap-4">
        {p.avatar_path ? <Photo path={p.avatar_path} alt="Sua foto" className="h-20 w-20 rounded-full" /> : <span className="grid h-20 w-20 place-items-center rounded-full bg-lilac-soft"><PenIcon size={56} /></span>}
        <div className="flex flex-col gap-2">
          <PickImage onPick={setAvatar}>{p.avatar_path ? "Trocar foto" : "Pôr uma foto (opcional)"}</PickImage>
          {p.avatar_path && (
            <Button
              variant="ghost"
              onClick={() => {
                store.removeFile(p.avatar_path!);
                setP({ ...p, avatar_path: null });
                store.saveProfile({ avatar_path: null });
              }}
            >
              Remover foto
            </Button>
          )}
        </div>
      </Card>

      <ProfileFields value={p} onChange={setP} />
      {problems.length > 0 && <Notice tone="rose">{problems.join(" ")}</Notice>}
      <Button big className="w-full" onClick={save}>
        Salvar alterações
      </Button>

      <Card className="space-y-3">
        <h2 className="text-lg font-extrabold">Conta</h2>
        {!store.demo && store.email && (
          <p className="text-sm">
            Conectada como <b className="break-all">{store.email}</b>
          </p>
        )}
        {store.pending > 0 && <Notice tone="sun">Há {store.pending} registro(s) esperando internet para serem enviados. Se sair agora, eles se perdem.</Notice>}
        {!store.demo && (
          <Button
            variant="soft"
            className="w-full"
            onClick={() => {
              if (store.pending > 0 && !confirm("Ainda há registros não enviados. Sair mesmo assim?")) return;
              void store.signOut();
            }}
          >
            Sair da conta
          </Button>
        )}
        <Button variant="danger" className="w-full" onClick={() => setConfirmDelete(true)}>
          Apagar minha conta e todos os dados
        </Button>
      </Card>

      <DeleteSheet open={confirmDelete} onClose={() => setConfirmDelete(false)} />
    </div>
  );
}

function DeleteSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const store = useStore();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <Sheet open={open} onClose={onClose} title="Apagar tudo? 🥺">
      <div className="space-y-3">
        <p>
          Isso apaga <b>para sempre</b> sua conta, todas as picadinhas, pesos, exames, pratos e <b>todas as fotos</b>, do servidor e deste celular. Não dá para desfazer.
        </p>
        <p className="text-sm text-muted">Para confirmar, escreva APAGAR:</p>
        <Input value={text} onChange={(e) => setText(e.target.value)} autoCapitalize="characters" />
        {error && <Notice tone="rose">{error}</Notice>}
        <Button
          variant="danger"
          big
          className="w-full"
          disabled={text.trim().toUpperCase() !== "APAGAR" || busy || (!store.demo && !store.online)}
          onClick={async () => {
            setBusy(true);
            setError(null);
            try {
              await store.deleteAccount();
            } catch (e) {
              setError(e instanceof Error ? e.message : String(e));
              setBusy(false);
            }
          }}
        >
          {busy ? "Apagando…" : !store.demo && !store.online ? "Precisa de internet" : "Apagar para sempre"}
        </Button>
      </div>
    </Sheet>
  );
}
