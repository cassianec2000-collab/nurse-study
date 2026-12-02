/** Página aberta pelo link "esqueci minha senha" do e-mail. */
import type { Metadata } from "next";
import { KeyRound } from "lucide-react";
import { Card, PageHeader } from "@/components/ui";
import { PasswordForm } from "@/components/account-forms";

export const metadata: Metadata = { title: "Nova senha" };

export default function NovaSenhaPage() {
  return (
    <div className="rise mx-auto max-w-md">
      <PageHeader icon={KeyRound} title="Nova senha" subtitle="Escolha uma senha nova para sua conta." />
      <Card>
        <PasswordForm />
      </Card>
    </div>
  );
}
