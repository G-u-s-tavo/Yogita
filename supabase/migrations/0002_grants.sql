-- Aplicada no projeto khmolnmaoojneiloffrx (yogita_grants).
-- Este projeto não concede privilégios de tabela aos papéis da Data API por padrão. A RLS continua sendo a barreira por usuário.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles, public.goals, public.sessions, public.routines, public.weekly_plan,
  public.projects, public.journal_entries, public.favorites, public.user_files, public.sync_log to authenticated;
-- check-ins são append-only: sem update nem delete pelo cliente
grant select, insert on public.checkins to authenticated;
