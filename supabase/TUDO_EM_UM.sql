-- =====================================================================
-- NURSE STUDY · SCRIPT ÚNICO (tudo em um)
-- Junta os scripts 0001 a 0006. Pode rodar quantas vezes quiser: não apaga nada.
-- Como usar: Supabase → Editor SQL → Nova consulta → cole TUDO → Executar.
-- =====================================================================

-- >>>>>>>>>> 0001_contas_e_progresso.sql <<<<<<<<<<
-- =====================================================================
-- NURSE STUDY · Etapa 2 · Contas, perfil e progresso
-- Como usar: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Pode rodar mais de uma vez sem problema.
--
-- Segurança (LGPD): toda tabela tem RLS ligado. As regras dizem
-- "cada pessoa só lê e altera as linhas em que user_id = ela mesma".
-- =====================================================================

-- ---------- Perfil de cada estudante ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  semester smallint check (semester between 1 and 12),
  daily_goal_minutes smallint not null default 60 check (daily_goal_minutes between 5 and 600),
  accepted_terms_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "perfil: ver o próprio" on public.profiles;
create policy "perfil: ver o próprio" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "perfil: editar o próprio" on public.profiles;
create policy "perfil: editar o próprio" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Cria o perfil automaticamente quando alguém se cadastra (e-mail ou Google)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, accepted_terms_at)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 80),
    case when new.raw_user_meta_data ? 'accepted_terms_at' then now() else null end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Tempo de estudo (alimenta meta do dia, sequência e Progresso) ----------
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  study_date date not null default current_date,
  minutes smallint not null check (minutes between 1 and 600),
  kind text not null default 'manual' check (kind in ('manual', 'pomodoro', 'tutor', 'questoes', 'flashcards')),
  created_at timestamptz not null default now()
);
create index if not exists study_sessions_user_date on public.study_sessions (user_id, study_date);

alter table public.study_sessions enable row level security;

drop policy if exists "estudo: tudo no que é meu" on public.study_sessions;
create policy "estudo: tudo no que é meu" on public.study_sessions
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Provas cadastradas ----------
create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  discipline text not null check (char_length(discipline) between 1 and 60),
  exam_date date not null,
  created_at timestamptz not null default now()
);
create index if not exists exams_user_date on public.exams (user_id, exam_date);

alter table public.exams enable row level security;

drop policy if exists "provas: tudo no que é meu" on public.exams;
create policy "provas: tudo no que é meu" on public.exams
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Diário de estágio ----------
create table if not exists public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  entry_date date not null default current_date,
  sector text not null default '' check (char_length(sector) <= 60),
  content text not null check (char_length(content) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index if not exists diary_user_date on public.diary_entries (user_id, entry_date desc);

alter table public.diary_entries enable row level security;

drop policy if exists "diário: tudo no que é meu" on public.diary_entries;
create policy "diário: tudo no que é meu" on public.diary_entries
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- LGPD: apagar a própria conta ----------
-- Apaga o usuário logado; o "on delete cascade" apaga perfil, estudos, provas e diário juntos.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'não autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- >>>>>>>>>> 0002_materiais.sql <<<<<<<<<<
-- =====================================================================
-- NURSE STUDY · Etapa 3 · Materiais (arquivos + texto lido)
-- Como usar: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- ---------- Tabela dos materiais ----------
create table if not exists public.materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  kind text not null check (kind in ('pdf', 'foto', 'slides', 'documento', 'texto')),
  discipline text not null check (char_length(discipline) between 1 and 60),
  topic text not null default '' check (char_length(topic) <= 80),
  storage_path text not null check (char_length(storage_path) <= 300),
  size_bytes integer not null check (size_bytes between 1 and 20971520), -- até 20 MB
  page_count integer not null default 1 check (page_count >= 0),
  ocr_pages integer not null default 0 check (ocr_pages >= 0),
  text_content text not null default '' check (char_length(text_content) <= 1000000),
  text_chars integer generated always as (char_length(text_content)) stored,
  -- Índice de busca em português (acha "medicamento" ao buscar "medicamentos")
  search tsvector generated always as (
    setweight(to_tsvector('portuguese', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('portuguese', coalesce(topic, '')), 'B') ||
    setweight(to_tsvector('portuguese', left(text_content, 500000)), 'C')
  ) stored,
  created_at timestamptz not null default now()
);
create index if not exists materials_user_created on public.materials (user_id, created_at desc);
create index if not exists materials_user_discipline on public.materials (user_id, discipline);
create index if not exists materials_search on public.materials using gin (search);

alter table public.materials enable row level security;

drop policy if exists "materiais: tudo no que é meu" on public.materials;
create policy "materiais: tudo no que é meu" on public.materials
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------- Limite de espaço por estudante (150 MB) ----------
create or replace function public.check_material_quota()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  used bigint;
begin
  select coalesce(sum(size_bytes), 0) into used from public.materials where user_id = new.user_id;
  if used + new.size_bytes > 150 * 1024 * 1024 then
    raise exception 'limite_de_espaco' using hint = 'A estudante atingiu 150 MB de materiais.';
  end if;
  return new;
end;
$$;

drop trigger if exists materials_quota on public.materials;
create trigger materials_quota
  before insert on public.materials
  for each row execute function public.check_material_quota();

-- ---------- Armazenamento dos arquivos originais ----------
-- Pasta privada "materiais". Cada estudante só mexe na pasta com o próprio id.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'materiais', 'materiais', false, 20971520,
  array[
    'application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'text/plain', 'text/markdown',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/octet-stream'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "arquivos: ver os meus" on storage.objects;
create policy "arquivos: ver os meus" on storage.objects
  for select to authenticated
  using (bucket_id = 'materiais' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "arquivos: enviar na minha pasta" on storage.objects;
create policy "arquivos: enviar na minha pasta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'materiais' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "arquivos: apagar os meus" on storage.objects;
create policy "arquivos: apagar os meus" on storage.objects
  for delete to authenticated
  using (bucket_id = 'materiais' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- >>>>>>>>>> 0003_tutor.sql <<<<<<<<<<
-- =====================================================================
-- NURSE STUDY · Etapa 4 · Tutor de Voz
-- Como usar: Supabase → SQL Editor → New query → cole TUDO → Run.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- ---------- Uso diário da IA (para manter o app grátis) ----------
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  messages integer not null default 0,
  audio_seconds integer not null default 0,
  primary key (user_id, day)
);

alter table public.ai_usage enable row level security;

-- A estudante pode VER o próprio uso, mas não pode alterar (só a função abaixo altera)
drop policy if exists "uso: ver o meu" on public.ai_usage;
create policy "uso: ver o meu" on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- Registra p_messages mensagens (0 ou 1) e segundos de áudio; devolve o total de mensagens do dia.
-- Se passar do limite, NÃO registra e devolve -1.
drop function if exists public.use_ai(date, integer, integer, integer);
create or replace function public.use_ai(p_day date, p_messages integer, p_audio_seconds integer, p_message_limit integer, p_audio_limit integer)
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  current_messages integer;
  current_audio integer;
begin
  if uid is null then
    raise exception 'não autenticado';
  end if;
  if p_messages not in (0, 1) or p_audio_seconds < 0 or p_audio_seconds > 120 then
    raise exception 'áudio inválido';
  end if;
  insert into public.ai_usage (user_id, day) values (uid, p_day) on conflict do nothing;
  select messages, audio_seconds into current_messages, current_audio
    from public.ai_usage where user_id = uid and day = p_day for update;
  if current_messages + p_messages > p_message_limit or current_audio + p_audio_seconds > p_audio_limit then
    return -1;
  end if;
  update public.ai_usage
     set messages = messages + p_messages, audio_seconds = audio_seconds + p_audio_seconds
   where user_id = uid and day = p_day;
  return current_messages + p_messages + 1; -- sempre > 0 quando permitido
end;
$$;

revoke all on function public.use_ai(date, integer, integer, integer, integer) from public, anon;
grant execute on function public.use_ai(date, integer, integer, integer, integer) to authenticated;

-- ---------- Erros para retomar depois ----------
create table if not exists public.tutor_mistakes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text not null check (char_length(topic) between 2 and 120),
  discipline text not null default '' check (char_length(discipline) <= 60),
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tutor_mistakes_user on public.tutor_mistakes (user_id, resolved, created_at desc);

alter table public.tutor_mistakes enable row level security;

drop policy if exists "erros: tudo no que é meu" on public.tutor_mistakes;
create policy "erros: tudo no que é meu" on public.tutor_mistakes
  for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- >>>>>>>>>> 0004_ajustes.sql <<<<<<<<<<
-- =====================================================================
-- NURSE STUDY · Ajustes: perfil garantido e voz natural
-- Como usar: Supabase → Editor SQL → Nova consulta → cole TUDO → Executar.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- Permite que a própria estudante crie o perfil se ele não existir
drop policy if exists "perfil: criar o próprio" on public.profiles;
create policy "perfil: criar o próprio" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));

-- Cria o perfil de quem já tem conta mas ficou sem perfil
insert into public.profiles (id, full_name)
select u.id, left(coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name', ''), 80)
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Caracteres de voz natural usados por dia (limite para continuar grátis)
alter table public.ai_usage add column if not exists tts_chars integer not null default 0;

create or replace function public.use_tts(p_day date, p_chars integer, p_limit integer)
returns boolean
language plpgsql
security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  used integer;
begin
  if uid is null then
    raise exception 'não autenticado';
  end if;
  if p_chars < 1 or p_chars > 2000 then
    raise exception 'texto inválido';
  end if;
  insert into public.ai_usage (user_id, day) values (uid, p_day) on conflict do nothing;
  select tts_chars into used from public.ai_usage where user_id = uid and day = p_day for update;
  if used + p_chars > p_limit then
    return false;
  end if;
  update public.ai_usage set tts_chars = tts_chars + p_chars where user_id = uid and day = p_day;
  return true;
end;
$$;

revoke all on function public.use_tts(date, integer, integer) from public, anon;
grant execute on function public.use_tts(date, integer, integer) to authenticated;

-- >>>>>>>>>> 0005_provas_estagio_carreira.sql <<<<<<<<<<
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

-- >>>>>>>>>> 0006_permissoes.sql <<<<<<<<<<
-- =====================================================================
-- NURSE STUDY · Permissões do app nas tabelas
-- Projetos novos do Supabase podem criar tabelas sem dar acesso ao app.
-- Este script libera o acesso (a segurança continua garantida pelas regras RLS:
-- cada estudante só vê e altera as próprias linhas).
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
