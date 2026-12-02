"use client";
/** Aba Fotos 📸: "Meu Antes e Depois" e "Meus Pratos", protegidas por PIN / Face ID (opcional). */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { PhotoLock } from "@/components/photo-lock";
import { Progresso } from "@/components/fotos/progresso";
import { Pratos } from "@/components/fotos/pratos";
import { Choice, PageTitle } from "@/components/ui";

export default function FotosPage() {
  return (
    <Suspense>
      <Fotos />
    </Suspense>
  );
}

function Fotos() {
  const params = useSearchParams();
  const router = useRouter();
  const tab = params.get("aba") === "pratos" ? "pratos" : "corpo";
  return (
    <div>
      <PageTitle
        emoji="📸"
        title="Minhas fotos"
        subtitle="100% privadas: só você vê"
        action={
          <Link href="/mais/privacidade" className="press grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-xl" aria-label="Privacidade das fotos">
            🔒
          </Link>
        }
      />
      <PhotoLock>
        <div className="mb-4">
          <Choice
            cols={2}
            value={tab}
            onChange={(v) => router.replace(v === "pratos" ? "/fotos?aba=pratos" : "/fotos")}
            options={[
              { value: "corpo", label: "🌸 Antes e Depois" },
              { value: "pratos", label: "🍽️ Meus Pratos" },
            ]}
          />
        </div>
        {tab === "corpo" ? <Progresso /> : <Pratos startNew={params.get("novo") === "1"} />}
      </PhotoLock>
    </div>
  );
}
