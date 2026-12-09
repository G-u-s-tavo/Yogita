-- Teste de RLS: rode com `supabase test db` ou no SQL Editor de um projeto de teste.
-- Prova que o usuário B não lê, altera nem apaga dados do usuário A.
begin;
insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a@teste.local'),
  ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b@teste.local');
insert into public.sessions (user_id, titulo) values ('00000000-0000-0000-0000-0000000000a1', 'sessão da A');
insert into public.checkins (user_id, energia, conforto) values ('00000000-0000-0000-0000-0000000000a1', 3, 3);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b2","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.sessions) = 0, 'B leu sessão de A';
  assert (select count(*) from public.checkins) = 0, 'B leu check-in de A';
  update public.sessions set titulo = 'invadido'; assert not found, 'B alterou sessão de A';
  delete from public.sessions; assert not found, 'B apagou sessão de A';
  begin insert into public.sessions (user_id, titulo) values ('00000000-0000-0000-0000-0000000000a1', 'forjada'); raise exception 'B inseriu como A';
  exception when insufficient_privilege or others then if sqlerrm = 'B inseriu como A' then raise; end if; end;
end $$;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);
do $$ begin
  assert (select count(*) from public.sessions) = 1, 'A não lê a própria sessão';
  update public.checkins set energia = 5; assert not found, 'check-in deveria ser append-only';
end $$;
rollback;
