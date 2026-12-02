# Manual da administradora do Nurse Study 💜

Este manual explica, sem programação, como cuidar do app no dia a dia.

## 1. Onde fica cada coisa

| Serviço | Para que serve | Endereço |
|---|---|---|
| **Vercel** | Publica o app (o link público) | vercel.com |
| **Supabase** | Contas, banco de dados e arquivos | supabase.com |
| **GitHub** | Guarda o código | github.com/cassianec2000-collab/nurse-study |
| **Google AI Studio (Gemini)** | IA principal do tutor, questões e resumos (grátis) | aistudio.google.com |
| **Mistral** | IA reserva: entra quando o Gemini fica sem cota (grátis) | console.mistral.ai |
| **Google Cloud** | Voz natural e login com Google | console.cloud.google.com |

Link do app: **https://nurse-study-six.vercel.app**

## 2. Configurações (Vercel → Configurações → Variáveis de ambiente)

Depois de mudar qualquer variável: **Implantações → ⋯ → Reimplantar**.

| Nome | O que é | Secreta? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do Supabase | não |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Chave pública do Supabase | não |
| `NEXT_PUBLIC_SITE_URL` | Link do app (para os e-mails) | não |
| `NEXT_PUBLIC_CONTACT_EMAIL` | E-mail de contato na página de Privacidade (opcional) | não |
| `AI_API_KEY` | Chave "principal" de qualquer IA (o app reconhece pelo formato) | **sim** |
| `GEMINI_API_KEY` | Chave do Gemini | **sim** |
| `MISTRAL_API_KEY` | Chave da Mistral (reserva) | **sim** |
| `GROQ_API_KEY` | Chave do Groq (opcional; também transforma voz em texto) | **sim** |
| `AI_MODEL` | Modelo de conversa (opcional; Gemini: `gemini-flash-latest`, com reservas automáticas) | não |
| `AI_STT_MODEL` | Só com Groq: modelo de voz → texto. Com Gemini, o próprio navegador reconhece a voz | não |
| `AI_DAILY_MESSAGES` | Limite de mensagens de IA por estudante por dia (padrão 60) | não |
| `AI_DAILY_AUDIO_SECONDS` | Limite de segundos de voz por estudante por dia (padrão 1200 = 20 min) | não |
| `TTS_API_KEY` | Chave do Google Cloud para a voz natural | **sim** |
| `TTS_VOICE` | Voz (padrão `pt-BR-Chirp3-HD-Aoede`, feminina) | não |
| `TTS_DAILY_CHARS` | Caracteres de voz natural por estudante por dia (padrão 6000) | não |

**Nunca** coloque chaves secretas no chat, no código ou no GitHub: só na Vercel.

### Fila de IAs
O app usa as IAs **em fila**: AI_API_KEY → Gemini → Mistral → Groq (só as que tiverem chave).
Se uma ficar sem cota ou fora do ar, ele passa para a próxima sozinho. O **Diagnóstico** mostra a fila.
Para usar só uma IA, deixe só a chave dela.

### Trocar a IA
- **Hoje o app usa o Gemini.** A chave fica em aistudio.google.com → *Get API key*. Crie a chave num **projeto SEM faturamento**, para continuar no plano gratuito.
- **"Modelo indisponível":** o Google aposentou o modelo. Veja os nomes atuais em ai.google.dev/gemini-api/docs/models e coloque em `AI_MODEL`.
- **Voltar para o Groq:** troque `AI_API_KEY` por uma chave `gsk_…`. A voz passa a ser reconhecida pelo servidor (Whisper).
- **Outra IA compatível** (OpenRouter etc.): defina `AI_BASE_URL`, `AI_API_KEY` e `AI_MODEL`.
- **Privacidade:** no plano gratuito do Gemini, o Google pode usar o conteúdo enviado. A página /privacidade já avisa isso.

### Trocar a voz
Outras vozes femininas Chirp 3 HD em pt-BR: `pt-BR-Chirp3-HD-Kore`, `pt-BR-Chirp3-HD-Leda`, `pt-BR-Chirp3-HD-Despina`.
Se a voz escolhida não existir, o app usa `pt-BR-Neural2-A` e, em último caso, a voz do celular.

## 3. Banco de dados (Supabase → Editor SQL)

**Jeito mais fácil:** rode o arquivo **`supabase/TUDO_EM_UM.sql`**, que junta todos os scripts (0001 a 0006). Pode rodar quantas vezes quiser: ele não apaga nada.
Os scripts separados ficam em `supabase/migrations`. Se algo não salvar, abra **Minha conta → Diagnóstico do app**.

- **Ver usuárias:** Autenticação → Usuários.
- **Apagar uma conta a pedido de alguém:** Autenticação → Usuários → ⋯ → *Delete user*.
- **Ver espaço usado:** Armazenamento (*Storage*) → materiais.

## 4. Custos (tudo começa grátis)

| Serviço | Plano grátis | Quando pode precisar pagar |
|---|---|---|
| Vercel | Hobby | Uso comercial ou tráfego muito alto |
| Supabase | 500 MB de banco e 1 GB de arquivos | Muitos materiais enviados (cada estudante tem até 150 MB) |
| Gemini (AI Studio) | Cota diária gratuita compartilhada | Se muitas pessoas usarem ao mesmo tempo, aparece "IA ocupada" |
| Google (voz) | 1 milhão de caracteres/mês nas vozes Chirp 3 HD | Mantenha o alerta de orçamento ligado |

**Atenção:** projetos grátis do Supabase **pausam depois de 7 dias sem uso**. Se o app parar de logar, entre no Supabase e clique em **Restore** (*Restaurar*).

## 5. Atualizar o app
Toda mudança enviada ao GitHub é publicada sozinha pela Vercel em cerca de 2 minutos.

## 6. LGPD em resumo
- Cada estudante só vê os próprios dados (regras RLS no banco).
- Em **Minha conta**, a estudante pode baixar todos os dados ou apagar a conta, e isso apaga tudo, inclusive os arquivos.
- A página **/privacidade** explica tudo em linguagem simples.
- Lembre as usuárias: **nunca** registrar dados de pacientes reais.

## 7. E-mails (opcional, mas recomendado)
Sem um serviço de e-mail próprio, o Supabase só envia e-mails para a dona do projeto. Por isso, "Confirmar e-mail" fica desligado e o "Esqueci minha senha" só funciona para você.

**Para ligar, usando o seu Gmail (grátis, até cerca de 500 e-mails por dia):**
1. Na sua Conta Google, ative a **verificação em duas etapas**.
2. Em **myaccount.google.com/apppasswords**, crie uma **senha de app** chamada `Nurse Study` e copie a senha de 16 letras.
3. No Supabase: **Autenticação → E-mails → Configurações de SMTP** (*SMTP Settings*) → ative **SMTP personalizado** (*Custom SMTP*):
   - Host: `smtp.gmail.com` · Porta: `587`
   - Usuário: o seu Gmail · Senha: a senha de app de 16 letras
   - Nome do remetente: `Nurse Study` · E-mail do remetente: o seu Gmail
4. Cole os modelos em português do arquivo `docs/emails-supabase.md`.
5. Pronto: "Esqueci minha senha" passa a funcionar para todas. Se quiser, religue "Confirmar e-mail".
