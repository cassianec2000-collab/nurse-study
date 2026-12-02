/**
 * MINHA CONTA — perfil, senha, privacidade (LGPD) e sair.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { Download, LogOut, ShieldCheck, Stethoscope, Trash2, UserRound } from "lucide-react";
import { Card, PageHeader, btn } from "@/components/ui";
import { DeleteAccountForm, PasswordForm, ProfileForm } from "@/components/account-forms";
import { ThemeToggle } from "@/components/theme-toggle";
import { InstallButton } from "@/components/install-app";
import { getViewer } from "@/lib/data";
import { signOut } from "@/lib/actions";

export const metadata: Metadata = { title: "Minha conta" };

export default async function ContaPage() {
  const viewer = await getViewer();
  return (
    <div className="rise space-y-5">
      <PageHeader icon={UserRound} title="Minha conta" subtitle="Seu perfil, sua privacidade, suas regras." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-xl font-semibold">Perfil</h2>
          <ProfileForm viewer={viewer} />
        </Card>
        <div className="space-y-5">
          <Card>
            <h2 className="mb-4 font-display text-xl font-semibold">Aparência e app</h2>
            <div className="space-y-3">
              <ThemeToggle withLabel />
              <InstallButton />
            </div>
          </Card>
          <Card>
            <h2 className="mb-4 font-display text-xl font-semibold">Trocar senha</h2>
            <PasswordForm />
          </Card>
        </div>
      </div>

      <Card>
        <h2 className="flex items-center gap-2 font-display text-xl font-semibold">
          <ShieldCheck size={22} className="text-teal-strong" aria-hidden /> Privacidade (LGPD)
        </h2>
        <p className="mt-2 text-muted">
          Seus dados são só seus: nenhuma outra estudante consegue ver seu progresso, provas ou diário. Você pode baixar uma cópia de
          tudo ou apagar sua conta quando quiser.{" "}
          <Link href="/privacidade" className="font-semibold text-primary-text underline">
            Ler a Política de Privacidade
          </Link>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="/conta/exportar" className={btn.soft}>
            <Download size={18} aria-hidden /> Baixar meus dados
          </a>
          <Link href="/conta/diagnostico" className={btn.ghost}>
            <Stethoscope size={18} aria-hidden /> Diagnóstico do app
          </Link>
          <form action={signOut}>
            <button type="submit" className={btn.ghost}>
              <LogOut size={18} aria-hidden /> Sair da conta
            </button>
          </form>
        </div>
        <details className="mt-6 rounded-2xl border border-line p-4">
          <summary className="flex cursor-pointer items-center gap-2 font-semibold text-pink-strong">
            <Trash2 size={18} aria-hidden /> Apagar minha conta
          </summary>
          <p className="my-3 text-sm text-muted">
            Isto apaga para sempre seu perfil, tempo de estudo, provas, diário e materiais enviados. Não dá para desfazer.
          </p>
          <DeleteAccountForm />
        </details>
      </Card>
    </div>
  );
}
