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
