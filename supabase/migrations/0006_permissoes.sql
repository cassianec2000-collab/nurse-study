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
