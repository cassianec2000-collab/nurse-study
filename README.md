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
| `src/lib/sample-data.ts` | Dados de exemplo (Etapa 1) |
| `src/lib/study.ts` | Cálculos (gotejamento, dose, metas) + testes em `study.test.ts` |
| `src/app/(app)/*` | Uma pasta por aba: tutor, materiais, provas, estagio, carreira, progresso |
| `src/app/entrar` | Tela de login |

> Ferramenta de estudo. Não substitui professores, preceptores nem protocolos do local de estágio.
