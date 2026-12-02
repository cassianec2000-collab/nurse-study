/**
 * DADOS DE EXEMPLO (Etapa 1)
 * Tudo aqui é fictício e serve só para ver o visual das telas.
 * Na Etapa 2 estes dados passam a vir do banco de dados de cada estudante.
 */
import {
  Accessibility,
  Activity,
  Baby,
  Bandage,
  Bone,
  Brain,
  Flower2,
  Globe,
  HeartPulse,
  HandHeart,
  Hospital,
  Microscope,
  Pill,
  Scale,
  Scissors,
  Siren,
  Stethoscope,
  type LucideIcon,
} from "lucide-react";
import type { Tone } from "@/components/ui";

export const SAMPLE_USER = {
  name: "Ana",
  semester: 6,
  streakDays: 12,
  todayMinutes: 45,
  goalMinutes: 60,
  dueFlashcards: 18,
};

export type Discipline = { slug: string; name: string; icon: LucideIcon; tone: Tone; files: number };

export const DISCIPLINES: Discipline[] = [
  { slug: "anatomia", name: "Anatomia", icon: Bone, tone: "primary", files: 8 },
  { slug: "fisiologia", name: "Fisiologia", icon: HeartPulse, tone: "pink", files: 6 },
  { slug: "farmacologia", name: "Farmacologia", icon: Pill, tone: "teal", files: 12 },
  { slug: "fundamentos", name: "Fundamentos", icon: HandHeart, tone: "amber", files: 9 },
  { slug: "semiologia", name: "Semiologia", icon: Stethoscope, tone: "primary", files: 7 },
  { slug: "saude-mulher", name: "Saúde da Mulher", icon: Flower2, tone: "pink", files: 5 },
  { slug: "saude-crianca", name: "Saúde da Criança", icon: Baby, tone: "teal", files: 4 },
  { slug: "saude-idoso", name: "Saúde do Idoso", icon: Accessibility, tone: "amber", files: 3 },
  { slug: "urgencia", name: "Urgência e Emergência", icon: Siren, tone: "pink", files: 6 },
  { slug: "saude-mental", name: "Saúde Mental", icon: Brain, tone: "primary", files: 4 },
  { slug: "clinica-medica", name: "Clínica Médica", icon: Hospital, tone: "teal", files: 5 },
  { slug: "clinica-cirurgica", name: "Clínica Cirúrgica", icon: Bandage, tone: "amber", files: 4 },
  { slug: "centro-cirurgico", name: "Centro Cirúrgico", icon: Scissors, tone: "primary", files: 3 },
  { slug: "uti", name: "UTI", icon: Activity, tone: "pink", files: 5 },
  { slug: "epidemiologia", name: "Epidemiologia", icon: Globe, tone: "teal", files: 2 },
  { slug: "microbiologia", name: "Microbiologia", icon: Microscope, tone: "amber", files: 3 },
  { slug: "etica", name: "Ética e Legislação", icon: Scale, tone: "primary", files: 2 },
];

export type MaterialStatus = "pronto" | "lendo" | "erro";
export type Material = {
  id: string;
  title: string;
  kind: "pdf" | "foto" | "slides" | "texto";
  discipline: string;
  topic: string;
  pages: number;
  status: MaterialStatus;
  addedAt: string;
};

export const MATERIALS: Material[] = [
  { id: "1", title: "Aula 3 – Antibióticos betalactâmicos", kind: "pdf", discipline: "Farmacologia", topic: "Antimicrobianos", pages: 42, status: "pronto", addedAt: "hoje" },
  { id: "2", title: "Foto do caderno – Sinais vitais", kind: "foto", discipline: "Semiologia", topic: "Exame físico", pages: 3, status: "lendo", addedAt: "hoje" },
  { id: "3", title: "Slides – Pré-natal de baixo risco", kind: "slides", discipline: "Saúde da Mulher", topic: "Pré-natal", pages: 58, status: "pronto", addedAt: "ontem" },
  { id: "4", title: "Resumo – Choque e reposição volêmica", kind: "texto", discipline: "Urgência e Emergência", topic: "Choque", pages: 4, status: "pronto", addedAt: "há 3 dias" },
  { id: "5", title: "Apostila escaneada – Curativos", kind: "pdf", discipline: "Fundamentos", topic: "Feridas", pages: 27, status: "erro", addedAt: "há 5 dias" },
];

export const NEXT_EXAM = {
  discipline: "Farmacologia",
  title: "P2 – Antimicrobianos e analgésicos",
  /** 6 dias depois de "hoje" no exemplo */
  inDays: 6,
  plan: [
    { day: "Hoje", task: "Betalactâmicos: mecanismo e cuidados", minutes: 40, done: true },
    { day: "Amanhã", task: "Aminoglicosídeos + nefrotoxicidade", minutes: 35, done: false },
    { day: "Sex", task: "20 questões + revisão de erros", minutes: 45, done: false },
    { day: "Sáb", task: "Analgésicos e AINEs", minutes: 40, done: false },
    { day: "Dom", task: "Cálculo de dosagem (10 exercícios)", minutes: 30, done: false },
    { day: "Seg", task: "Simulado oral com o tutor", minutes: 30, done: false },
  ],
};

export const SAMPLE_QUESTION = {
  discipline: "Farmacologia",
  statement:
    "Paciente em uso de gentamicina há 5 dias. Qual achado deve ser comunicado imediatamente à equipe, por sugerir um efeito adverso típico desse fármaco?",
  options: [
    "Aumento do apetite",
    "Redução do débito urinário e zumbido",
    "Sonolência leve após as refeições",
    "Pele seca nas mãos",
  ],
  correct: 1,
  explanation:
    "Aminoglicosídeos como a gentamicina são nefrotóxicos e ototóxicos. Oligúria sugere lesão renal e zumbido sugere ototoxicidade. Por isso se monitoram diurese, função renal e audição.",
  mnemonic: "Mnemônico: “GENTA machuca RIM e OUVIDO” (nefro + oto).",
};

export const SAMPLE_FLASHCARDS = [
  { front: "Quais são os 9 certos da medicação?", back: "Paciente, medicamento, via, hora, dose, registro, orientação, forma e resposta certos." },
  { front: "Valor normal de frequência respiratória no adulto?", back: "12 a 20 incursões respiratórias por minuto (irpm)." },
  { front: "O que significa a sigla SBAR?", back: "Situação, Breve histórico, Avaliação e Recomendação. Estrutura da passagem de plantão." },
];

export const TUTOR_MODES = [
  { id: "livre", label: "Conversa livre", hint: "Pergunte qualquer coisa: explico, resumo, crio flashcards e questões." },
  { id: "simulado", label: "Simulado oral", hint: "Eu pergunto, você responde em voz alta." },
  { id: "explique", label: "Explique-me", hint: "Você pede, eu explico de um jeito simples." },
  { id: "relampago", label: "Revisão relâmpago", hint: "Perguntas rápidas em 5 minutos." },
  { id: "caso", label: "Caso clínico", hint: "Um paciente fictício para raciocinar junto." },
  { id: "plantao", label: "Passagem de plantão", hint: "Treine o SBAR comigo." },
  { id: "entrevista", label: "Entrevista de emprego", hint: "Eu sou a recrutadora: treine suas respostas." },
] as const;

export type ChatMessage = {
  id: string;
  from: "tutor" | "student";
  text: string;
  source?: { type: "material"; name: string } | { type: "geral" };
};

export const SAMPLE_CHAT: ChatMessage[] = [
  {
    id: "1",
    from: "tutor",
    text: "Oi, Ana! Vamos treinar Farmacologia? Me diga: por que a gentamicina exige atenção com a função renal?",
    source: { type: "material", name: "Aula 3 – Antibióticos" },
  },
  { id: "2", from: "student", text: "Porque ela é hepatotóxica?" },
  {
    id: "3",
    from: "tutor",
    text: "Quase! O problema principal é nos rins: ela é nefrotóxica, e também ototóxica. Lembre: “GENTA machuca RIM e OUVIDO”. Vou guardar essa e te perguntar de novo amanhã, combinado?",
    source: { type: "geral" },
  },
];

export const WEEK_HOURS = [
  { day: "Seg", minutes: 50 },
  { day: "Ter", minutes: 75 },
  { day: "Qua", minutes: 30 },
  { day: "Qui", minutes: 90 },
  { day: "Sex", minutes: 60 },
  { day: "Sáb", minutes: 20 },
  { day: "Dom", minutes: 45 },
];

export const ACCURACY = [
  { discipline: "Fundamentos", pct: 88 },
  { discipline: "Semiologia", pct: 81 },
  { discipline: "Saúde da Mulher", pct: 74 },
  { discipline: "Farmacologia", pct: 62 },
  { discipline: "Urgência e Emergência", pct: 55 },
];

export const WEAK_POINTS = [
  { topic: "Aminoglicosídeos", discipline: "Farmacologia", errors: 5 },
  { topic: "Escala de Glasgow", discipline: "Urgência e Emergência", errors: 4 },
  { topic: "Cálculo de gotejamento", discipline: "Fundamentos", errors: 3 },
];

export const ACHIEVEMENTS = [
  { title: "Primeira semana", desc: "7 dias seguidos", unlocked: true },
  { title: "Voz confiante", desc: "10 simulados orais", unlocked: true },
  { title: "Mestre do SBAR", desc: "5 passagens de plantão", unlocked: true },
  { title: "Maratonista", desc: "30 dias seguidos", unlocked: false },
  { title: "Calculista", desc: "50 cálculos certos", unlocked: false },
  { title: "Nota 10", desc: "Acerte 100% de um simulado", unlocked: false },
];
