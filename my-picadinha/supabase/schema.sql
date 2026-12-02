-- =====================================================================
-- MY PICADINHA 💉 — banco de dados (rode inteiro no Supabase → SQL Editor)
-- Pode rodar de novo sem problema: cria só o que ainda não existe.
-- Regra de ouro: cada amiga só enxerga e mexe nas PRÓPRIAS linhas e fotos (RLS).
-- =====================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '',
  avatar_path text,
  age int check (age is null or age >= 18),
  height_cm numeric,
  start_weight numeric,
  goal_weight numeric,
  objective text not null default 'emagrecer' check (objective in ('emagrecer', 'diabetes', 'ambos')),
  start_date date,
  duration_months int,
  medication text not null default 'Mounjaro',
  injection_weekday int not null default 1 check (injection_weekday between 0 and 6),
  injection_time text not null default '20:00',
  current_dose numeric not null default 2.5,
  next_dose_prescribed numeric,
  next_dose_note text,
  second_reminder_hours int not null default 3,
  photo_reminder_weeks int not null default 0,
  timezone text not null default 'America/Sao_Paulo',
  blur_faces boolean not null default true,
  watermark boolean not null default true,
  water_goal_ml int not null default 2000,
  protein_goal_g int,
  updated_at timestamptz not null default now()
);

create table if not exists public.injections (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  taken_at timestamptz not null,
  dose_mg numeric not null,
  site text not null,
  notes text
);

create table if not exists public.weights (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  date date not null,
  weight_kg numeric,
  waist_cm numeric,
  hip_cm numeric,
  notes text
);

create table if not exists public.photos (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  taken_on date not null,
  angle text not null,
  path text not null,
  weight_kg numeric,
  week int,
  dose_mg numeric
);

create table if not exists public.meals (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  eaten_at timestamptz not null,
  meal_type text not null,
  note text,
  path text,
  analysis jsonb
);

-- água, vitaminas, exames, glicemia e sintomas
create table if not exists public.entries (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  kind text not null,
  date date not null,
  data jsonb not null default '{}'
);

-- celulares que recebem os lembretes
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

-- lembretes já enviados (para não mandar duas vezes)
create table if not exists public.reminder_log (
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  ref text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, kind, ref)
);

create index if not exists injections_user on public.injections (user_id, taken_at);
create index if not exists weights_user on public.weights (user_id, date);
create index if not exists photos_user on public.photos (user_id, taken_on);
create index if not exists meals_user on public.meals (user_id, eaten_at);
create index if not exists entries_user on public.entries (user_id, kind, date);

-- ---------- Segurança: cada uma só vê o que é seu ----------
alter table public.profiles enable row level security;
alter table public.injections enable row level security;
alter table public.weights enable row level security;
alter table public.photos enable row level security;
alter table public.meals enable row level security;
alter table public.entries enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_log enable row level security; -- sem regras: só o servidor (chave secreta) acessa

drop policy if exists "dona" on public.profiles;
create policy "dona" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

do $$
declare t text;
begin
  foreach t in array array['injections', 'weights', 'photos', 'meals', 'entries', 'push_subscriptions'] loop
    execute format('drop policy if exists "dona" on public.%I', t);
    execute format('create policy "dona" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon;
grant select, insert, update, delete on public.profiles, public.injections, public.weights, public.photos,
  public.meals, public.entries, public.push_subscriptions to authenticated;

-- ---------- Fotos: pasta privada, uma subpasta por amiga ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false;

drop policy if exists "fotos da dona" on storage.objects;
create policy "fotos da dona" on storage.objects for all to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
