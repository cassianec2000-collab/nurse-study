# Nurse Study 💜

Parceira de estudos para estudantes de Enfermagem: tutor de voz, provas, estágio e carreira.

## Como rodar no computador
```bash
npm install      # instala as dependências (só na primeira vez)
npm run dev      # abre o app em http://localhost:3000
npm test         # roda os testes
```

## Onde fica cada coisa
| Pasta / arquivo | O que é |
|---|---|
| `src/app/globals.css` | Cores (modo claro e escuro) e animações |
| `src/components/logo.tsx` | Logo (estetoscópio em coração) |
| `src/components/ui.tsx` | Peças visuais: cartões, botões, selos |
| `src/components/app-shell.tsx` | Menu lateral e barra inferior |
| `src/lib/navigation.ts` | Lista das abas |
| `src/lib/sample-data.ts` | Dados do modo demonstração |
| `src/lib/study.ts` | Cálculos (gotejamento, dose, metas) + testes em `study.test.ts` |
| `src/app/(app)/*` | Uma pasta por aba: tutor, materiais, provas, estagio, carreira, progresso |
| `src/app/entrar` | Tela de login |
| `src/app/api/*` | Rotas do servidor que falam com a IA (tutor, voz, geração de conteúdo) |
| `src/lib/ai/*` | Regras do tutor, geradores de questões/resumos e conexão com a IA |
| `src/lib/content/estagio.ts` | Textos dos guias de setor e dos procedimentos |
| `src/lib/planner.ts` · `src/lib/srs.ts` | Cronograma automático e repetição espaçada |
| `supabase/migrations` | Scripts do banco (rodar em ordem no Editor SQL) |

## Manual
Para configurar, trocar a IA ou a voz, ver custos e cuidar das usuárias, leia **[docs/MANUAL.md](docs/MANUAL.md)**.

> Ferramenta de estudo. Não substitui professores, preceptores nem protocolos do local de estágio.
