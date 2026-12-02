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
