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
