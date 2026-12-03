# Manual do My Picadinha 💜

Tudo é gratuito para um grupo pequeno (Supabase, Vercel e a cota grátis do Gemini).

## 1. Banco de dados (Supabase)
1. Crie um projeto em supabase.com (região **São Paulo**).
2. **SQL Editor** → cole e rode `supabase/schema.sql`. Isso cria as tabelas, a pasta privada `fotos`
   e as regras que fazem cada amiga ver só os próprios dados.
3. **Authentication → Sign In / Providers → Email**: deixe ligado.
   - Para um grupo de amigas, dá para **desligar "Confirm email"** (fica mais simples).
   - Se deixar ligado: em **Authentication → Emails**, nos modelos **Confirm signup** e **Reset password**,
     acrescente a linha `Seu código: {{ .Token }}`. No iPhone, o link do e-mail abre no Safari
     e não no app instalado; com o código, ela digita direto no app.
4. **E-mails que chegam de verdade (grátis, pelo Gmail)**: o envio padrão do Supabase é muito limitado.
   - Numa conta Gmail (de preferência uma só para o app), ligue a **Verificação em duas etapas** e crie uma
     **Senha de app** em myaccount.google.com/apppasswords (16 letras).
   - Supabase → **Authentication → Emails → SMTP Settings** → ligue *Enable custom SMTP*:
     Sender email = o Gmail · Sender name = My Picadinha · Host = `smtp.gmail.com` · Port = `465` ·
     Username = o Gmail · Password = a senha de app (sem espaços) → Save.
   - Em **Authentication → Emails → Templates → Reset Password**, acrescente `Seu código: {{ .Token }}`.
5. **Authentication → URL Configuration**: em *Site URL* e *Redirect URLs*, coloque o endereço do app na Vercel.
6. Depois que todas criarem conta, você pode desligar novos cadastros (Authentication → "Allow new users to sign up").

## 2. Publicar (Vercel)
1. Importe o repositório na Vercel e, em **Root Directory**, escolha `my-picadinha`.
2. Em **Settings → Environment Variables**, preencha (veja `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (Supabase → Project Settings → API)
   - `SUPABASE_SECRET_KEY` (chave **secreta**: só aqui, nunca no código) — para apagar contas e enviar lembretes
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` — gere com `npm run vapid`
   - `CRON_SECRET` — invente uma frase longa
   - `GEMINI_API_KEY` (aistudio.google.com) e, se quiser reservas, `MISTRAL_API_KEY` / `GROQ_API_KEY`
   - `NEXT_PUBLIC_SITE_URL` (endereço do app) e `NEXT_PUBLIC_CONTACT_EMAIL` (opcional)
3. Faça um novo deploy.

## 3. Lembretes (a cada 15 minutos)
No SQL Editor do Supabase, abra `supabase/lembretes.sql`, troque o endereço do app e o `CRON_SECRET`, e rode.
Para conferir: `select * from cron.job_run_details order by start_time desc limit 5;`

## 4. Instalar no celular (mande isto para as amigas)
- **iPhone**: abra o link no **Safari** → Compartilhar ⬆️ → **Adicionar à Tela de Início**. Abra pelo ícone,
  vá em Mais → Lembretes → **Ligar lembretes**. (Notificações precisam do app instalado, iOS 16.4+.)
- **Android**: abra no **Chrome** → ⋮ → **Instalar app**. Depois Mais → Lembretes → Ligar.

## Como funciona
- **Offline**: tudo que ela registra fica no celular e é enviado quando a internet volta.
  A IA dos pratos precisa de internet; sem ela, o prato fica guardado com "Avaliar agora" para depois.
- **Fotos**: ficam na pasta privada `fotos/<id-da-amiga>/`, que só a dona acessa. O rosto é borrado
  **no celular, antes de enviar** (detector do navegador quando existe; senão, pela posição da silhueta,
  e ela pode arrastar o círculo). A trava por PIN/Face ID vale para aquele celular.
- **IA dos pratos**: só a foto do prato vai para a IA, sem nome ou e-mail. Limite de 30 avaliações por dia
  por pessoa (mude com `AI_DAILY_PLATES`).
- **Apagar conta**: Mais → Meu perfil. Apaga fotos, dados e a conta, sem volta.

## Regras de saúde usadas no app
- Dose esquecida: faltando **4 dias ou mais** para a próxima, aplicar assim que lembrar; menos que isso, pular.
- Bula: começa com 2,5 mg por 4 semanas; sobe 2,5 mg a cada no mínimo 4 semanas, até 15 mg.
- Sempre com "siga a orientação do seu médico". Marcas sem registro na Anvisa listadas em `src/lib/tratamento.ts` (`SEM_REGISTRO`).
