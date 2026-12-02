# My Picadinha 💉💜

Diário carinhoso do tratamento com tirzepatida (Mounjaro), para um grupo pequeno de amigas.
App web instalável (PWA): abre por um link e vai para a tela inicial do iPhone e do Android.
Funciona sem internet, manda lembretes e guarda as fotos com privacidade. Sem vendas, anúncios ou pagamentos.

## Rodar no computador
```bash
cd my-picadinha
npm install
npm run dev      # http://localhost:3000 (sem .env.local abre em "modo demonstração")
npm test         # regras do tratamento, lembretes e avaliação dos pratos
```

## Onde fica cada coisa
| Pasta / arquivo | O que é |
|---|---|
| `src/app/globals.css` | Cores (verde-água, lilás e branco; modo escuro automático) |
| `src/components/logo.tsx` | Logo: canetinha com coraçãozinho |
| `src/app/(app)/*` | As abas: Início, Picadinha, Fotos, Evolução e Mais (dieta, vitaminas, exames, diabetes, perfil…) |
| `src/lib/tratamento.ts` | Semana da jornada, dose esquecida, rodízio de locais, bula, aviso Anvisa |
| `src/lib/lembretes.ts` | Quem recebe lembrete e quando |
| `src/lib/store.tsx` | Guarda os dados no celular e envia ao servidor quando há internet |
| `src/lib/imagem.ts` · `src/components/camera.tsx` | Câmera com silhueta, borrar rosto, imagem de comparação |
| `src/lib/trava.ts` | PIN e Face ID / digital da aba Fotos |
| `src/app/api/prato` | IA que avalia o prato |
| `src/app/api/lembretes` | Envia as notificações (chamado a cada 15 min) |
| `src/app/api/conta/apagar` | Apaga a conta, os dados e as fotos |
| `public/sw.js` | Modo offline + notificações |
| `supabase/schema.sql` · `supabase/lembretes.sql` | Banco, regras de segurança e agendador |

## Colocar no ar
Passo a passo em **[docs/MANUAL.md](docs/MANUAL.md)**.

> Diário pessoal. Não substitui o médico, não faz diagnóstico e não prescreve doses.
