-- =====================================================================
-- MY PICADINHA 💉 — agendador dos lembretes (rode DEPOIS do schema.sql)
-- A cada 15 minutos o Supabase chama o app, que decide quem precisa de lembrete.
-- Antes de rodar, troque:
--   SEU-APP.vercel.app  → o endereço do app na Vercel
--   SUA-SENHA-DO-CRON   → o mesmo valor de CRON_SECRET colocado na Vercel
-- =====================================================================

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('my-picadinha-lembretes')
where exists (select 1 from cron.job where jobname = 'my-picadinha-lembretes');

select cron.schedule(
  'my-picadinha-lembretes',
  '*/15 * * * *',
  $$
  select net.http_get(
    url := 'https://SEU-APP.vercel.app/api/lembretes',
    headers := jsonb_build_object('Authorization', 'Bearer SUA-SENHA-DO-CRON'),
    timeout_milliseconds := 30000
  );
  $$
);

-- Para conferir se está rodando:
--   select * from cron.job_run_details order by start_time desc limit 5;
