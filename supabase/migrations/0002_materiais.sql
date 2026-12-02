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
