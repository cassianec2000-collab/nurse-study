/**
 * Política de Privacidade e Termos de Uso (LGPD), em linguagem simples.
 * O e-mail de contato vem da variável NEXT_PUBLIC_CONTACT_EMAIL.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";
import { Disclaimer } from "@/components/ui";
import { AI, aiProviderName } from "@/lib/ai/config";

export const metadata: Metadata = { title: "Privacidade e Termos" };

const UPDATED = "2 de dezembro de 2026";

export default function PrivacidadePage() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <div className="flex items-center justify-between">
        <Logo compact />
        <Link href="/" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-text hover:underline">
          <ArrowLeft size={16} aria-hidden /> Voltar
        </Link>
      </div>

      <article className="mt-8 space-y-6 leading-relaxed [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:text-ink/90">
        <header>
          <h1 className="font-display text-3xl font-semibold">Privacidade e Termos de Uso</h1>
          <p className="mt-1 text-sm text-muted">Atualizado em {UPDATED}</p>
        </header>

        <p>
          O Nurse Study é um app gratuito, feito por e para estudantes de Enfermagem. Levamos seus dados a sério e seguimos a Lei Geral de
          Proteção de Dados (LGPD, Lei 13.709/2018). Aqui está, sem juridiquês, o que fazemos com eles.
        </p>

        <h2>1. Quais dados guardamos</h2>
        <ul>
          <li>Conta: nome, e-mail e senha (a senha é guardada de forma criptografada; ninguém consegue lê-la).</li>
          <li>Perfil: semestre e meta diária de estudo.</li>
          <li>Estudo: tempo estudado, provas cadastradas e registros do diário de estágio.</li>
          <li>Nas próximas versões: os materiais que você enviar e as conversas com o tutor.</li>
        </ul>

        <h2>2. Para que usamos</h2>
        <p>
          Só para fazer o app funcionar para você: mostrar seu progresso, sua sequência, suas provas e seus registros. Não vendemos, não
          alugamos e não usamos seus dados para propaganda.
        </p>

        <h2>3. Quem pode ver</h2>
        <p>
          Só você. O banco de dados tem regras de segurança que impedem que uma estudante veja os dados de outra. Os dados ficam guardados
          no Supabase (serviço de banco de dados) e o app roda na Vercel; esses serviços podem armazenar dados fora do Brasil, com
          medidas de segurança adequadas.
        </p>

        <h2>4. Inteligência artificial</h2>
        <p>
          As conversas com o tutor, as questões, os resumos e os trechos dos materiais usados nelas são processados por{" "}
          <strong>{aiProviderName()}</strong>.{" "}
          {AI.provider === "gemini"
            ? "No plano gratuito do Google, o conteúdo enviado pode ser lido e usado pelo Google para melhorar seus produtos. "
            : ""}
          Por isso, <strong>não envie dados pessoais seus ou de outras pessoas</strong> nas conversas e nos materiais. A voz que você fala ao tutor é
          transformada em texto pelo serviço de IA ou pelo reconhecimento de voz do seu navegador ou celular, e a voz natural do tutor é gerada pelo
          Google Cloud.
        </p>

        <h2>5. Dados de pacientes: não use</h2>
        <p>
          Nunca escreva nomes, prontuários, fotos ou qualquer dado que identifique pacientes reais, no diário, nos materiais ou nas
          conversas. Isso protege os pacientes e você, conforme o Código de Ética da Enfermagem.
        </p>

        <h2>6. Seus direitos</h2>
        <ul>
          <li>Ver e corrigir seus dados a qualquer momento, em Minha conta.</li>
          <li>Baixar uma cópia de tudo em “Baixar meus dados”.</li>
          <li>Apagar sua conta e todos os dados em “Apagar minha conta”; a exclusão é imediata e definitiva.</li>
          <li>Tirar dúvidas{contact ? <> pelo e-mail <a className="font-semibold text-primary-text underline" href={`mailto:${contact}`}>{contact}</a></> : " com a administradora do app"}.</li>
        </ul>

        <h2>7. Termos de uso</h2>
        <ul>
          <li>O Nurse Study é uma ferramenta de estudo. Não substitui professores, preceptores, protocolos institucionais nem orientação profissional.</li>
          <li>Nunca use o app para decidir o cuidado de um paciente real.</li>
          <li>Use com respeito: não envie conteúdo ilegal, ofensivo ou protegido por direitos autorais sem permissão.</li>
          <li>O app é gratuito e pode ter limites de uso diário para que continue gratuito para todas.</li>
        </ul>

        <Disclaimer />
      </article>
    </div>
  );
}
