-- =====================================================================
-- NURSE STUDY · Etapa 5 · Provas, Estágio e Carreira
-- Como usar: Supabase → Editor SQL → Nova consulta → cole TUDO → Executar.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- ---------- Cronograma de cada prova (tarefas por dia) ----------
create table if not exists public.exam_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exam_id uuid not null references public.exams (id) on delete cascade,
  task_date date not null,
  title text not null check (char_length(title) between 1 and 160),
  minutes smallint not null default 30 check (minutes between 5 and 240),
  done boolean not null default false,
  position smallint not null default 0
);
create index if not exists exam_tasks_user_date on public.exam_tasks (user_id, task_date);
alter table public.exam_tasks enable row level security;
drop policy if exists "cronograma: tudo no que é meu" on public.exam_tasks;
create policy "cronograma: tudo no que é meu" on public.exam_tasks
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Respostas das questões (acerto por disciplina e banco de erros) ----------
create table if not exists public.question_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  discipline text not null default '' check (char_length(discipline) <= 60),
  kind text not null check (kind in ('multipla', 'discursiva', 'caso', 'calculo')),
  question jsonb not null,
  answer text not null default '' check (char_length(answer) <= 4000),
  correct boolean not null,
  reviewed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists attempts_user_created on public.question_attempts (user_id, created_at desc);
alter table public.question_attempts enable row level security;
drop policy if exists "questões: tudo no que é meu" on public.question_attempts;
create policy "questões: tudo no que é meu" on public.question_attempts
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Flashcards com repetição espaçada ----------
create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  discipline text not null default '' check (char_length(discipline) <= 60),
  front text not null check (char_length(front) between 1 and 500),
  back text not null check (char_length(back) between 1 and 1000),
  ease real not null default 2.5,
  interval_days integer not null default 0,
  repetitions integer not null default 0,
  due_date date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists flashcards_user_due on public.flashcards (user_id, due_date);
alter table public.flashcards enable row level security;
drop policy if exists "flashcards: tudo no que é meu" on public.flashcards;
create policy "flashcards: tudo no que é meu" on public.flashcards
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Resumos e mapas mentais gerados dos materiais ----------
create table if not exists public.study_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  material_id uuid references public.materials (id) on delete cascade,
  kind text not null check (kind in ('resumo', 'mapa')),
  title text not null check (char_length(title) between 1 and 160),
  content jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists notes_user_created on public.study_notes (user_id, created_at desc);
alter table public.study_notes enable row level security;
drop policy if exists "resumos: tudo no que é meu" on public.study_notes;
create policy "resumos: tudo no que é meu" on public.study_notes
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Metas de carreira (1, 5 e 10 anos) ----------
create table if not exists public.career_goals (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  horizon smallint not null check (horizon in (1, 5, 10)),
  goal text not null default '' check (char_length(goal) <= 300),
  progress smallint not null default 0 check (progress between 0 and 100),
  updated_at timestamptz not null default now(),
  primary key (user_id, horizon)
);
alter table public.career_goals enable row level security;
drop policy if exists "metas: tudo no que é meu" on public.career_goals;
create policy "metas: tudo no que é meu" on public.career_goals
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Check-in de bem-estar ----------
create table if not exists public.wellbeing_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  mood smallint not null check (mood between 1 and 4),
  created_at timestamptz not null default now()
);
alter table public.wellbeing_checkins enable row level security;
drop policy if exists "bem-estar: tudo no que é meu" on public.wellbeing_checkins;
create policy "bem-estar: tudo no que é meu" on public.wellbeing_checkins
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
