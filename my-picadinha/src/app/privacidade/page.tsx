import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Privacidade" };

const contato = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export default function PrivacidadePage() {
  return (
    <main className="safe-top mx-auto max-w-lg space-y-4 px-5 py-8 leading-relaxed">
      <Logo />
      <h1 className="text-2xl font-extrabold">Política de privacidade 💜</h1>
      <p>O My Picadinha é um app pessoal e sem fins comerciais, feito para um grupo pequeno de amigas. Não tem vendas, anúncios nem pagamentos.</p>
      <h2 className="text-lg font-extrabold">O que guardamos</h2>
      <p>Os dados que você mesma registra: perfil, picadinhas, peso e medidas, fotos, pratos, vitaminas, exames, glicemias e sintomas. São dados de saúde (dados sensíveis pela LGPD) e usados só para mostrar o seu próprio acompanhamento.</p>
      <h2 className="text-lg font-extrabold">Quem vê</h2>
      <p>
        Só você. Cada conta só tem acesso às próprias informações e às próprias fotos, que ficam numa pasta privada. Uma cópia também fica guardada no seu celular para o app funcionar sem internet. Nada é compartilhado, vendido ou usado para anúncios.
      </p>
      <h2 className="text-lg font-extrabold">Inteligência artificial</h2>
      <p>Quando você pede a avaliação de um prato, a foto do prato (sem seu nome ou e-mail) é enviada a um serviço de IA só para gerar a análise. O app não envia fotos do corpo para a IA.</p>
      <h2 className="text-lg font-extrabold">Apagar tudo</h2>
      <p>Em Mais → Meu perfil → “Apagar minha conta e todos os dados”, tudo é apagado para sempre, inclusive as fotos.</p>
      <h2 className="text-lg font-extrabold">Importante</h2>
      <p>O app é um diário de acompanhamento. Não faz diagnóstico, não substitui consultas e não prescreve doses. Siga sempre a orientação do seu médico. Uso apenas por maiores de 18 anos.</p>
      {contato && (
        <p>
          Dúvidas: <a href={`mailto:${contato}`} className="font-bold underline">{contato}</a>
        </p>
      )}
      <Link href="/" className="inline-block font-bold text-lilac-strong">
        ‹ Voltar ao app
      </Link>
    </main>
  );
}
