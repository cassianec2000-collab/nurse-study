/** Formatos dos dados guardados no app (iguais às tabelas do Supabase). */

export type Objetivo = "emagrecer" | "diabetes" | "ambos";
export type LocalAplicacao = "barriga-esq" | "barriga-dir" | "coxa-esq" | "coxa-dir" | "braco-esq" | "braco-dir";
export type Angulo = "frente" | "lado" | "costas";
export type Refeicao = "cafe" | "lanche-manha" | "almoco" | "lanche-tarde" | "jantar" | "ceia";

export type Profile = {
  id: string;
  nickname: string;
  avatar_path: string | null;
  age: number | null;
  height_cm: number | null;
  start_weight: number | null;
  goal_weight: number | null;
  objective: Objetivo;
  start_date: string | null; // AAAA-MM-DD
  duration_months: number | null; // null = contínuo
  medication: string; // "Mounjaro" ou o nome digitado
  injection_weekday: number; // 0 = domingo
  injection_time: string; // "HH:MM"
  current_dose: number;
  next_dose_prescribed: number | null;
  next_dose_note: string | null;
  second_reminder_hours: number;
  photo_reminder_weeks: number; // 0 = desligado
  timezone: string;
  blur_faces: boolean;
  watermark: boolean;
  water_goal_ml: number;
  protein_goal_g: number | null;
  updated_at?: string;
};

export type Injection = {
  id: string;
  user_id: string;
  taken_at: string; // ISO
  dose_mg: number;
  site: LocalAplicacao;
  notes: string | null;
};

export type WeightEntry = {
  id: string;
  user_id: string;
  date: string; // AAAA-MM-DD
  weight_kg: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  notes: string | null;
};

export type ProgressPhoto = {
  id: string;
  user_id: string;
  taken_on: string; // AAAA-MM-DD
  angle: Angulo;
  path: string;
  weight_kg: number | null;
  week: number | null;
  dose_mg: number | null;
};

export type PlateAnalysis = {
  itens: string;
  porcao: string;
  proteina_g: number;
  calorias: number;
  carboidratos_g: number;
  gorduras_g: number;
  fibras_g: number;
  nota: number;
  selo: "campeao" | "bom" | "ajustar";
  elogio: string;
  dicas: string[];
  demo?: boolean;
};

export type Meal = {
  id: string;
  user_id: string;
  eaten_at: string; // ISO
  meal_type: Refeicao;
  note: string | null;
  path: string | null;
  analysis: PlateAnalysis | null;
};

/** Registros simples do menu "Mais": água, vitaminas, exames, glicemia, sintomas. */
export type EntryKind = "agua" | "vitamina" | "suplemento" | "exame" | "glicemia" | "sintoma";
export type Entry = {
  id: string;
  user_id: string;
  kind: EntryKind;
  date: string; // AAAA-MM-DD
  data: Record<string, unknown>;
};

export type TableName = "injections" | "weights" | "photos" | "meals" | "entries";
export type Row = Injection | WeightEntry | ProgressPhoto | Meal | Entry;
