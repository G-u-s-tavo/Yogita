-- Yogita: esquema inicial. RLS em TODAS as tabelas de usuário. Só a chave anon é usada no cliente.
create extension if not exists pgcrypto;

-- macro manual: colunas comuns
create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  nome text check (char_length(nome) <= 80), avatar_path text, fuso text, idioma text default 'pt-BR',
  tema text default 'auto' check (tema in ('claro','escuro','auto')),
  onboarding jsonb not null default '{}', preferencias jsonb not null default '{}',
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.goals (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null check (char_length(titulo) between 1 and 200), descricao text default '' check (char_length(descricao) <= 4000),
  tipo text not null default 'livre' check (tipo in ('fisico','respiratorio','meditativo','estudo','livre')),
  status text not null default 'ativo' check (status in ('ativo','pausado','concluido')),
  inicio date, fim date, -- sem prazo punitivo: fim é só uma data de referência
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.sessions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null check (char_length(titulo) <= 200), tipo text default 'livre', data_planejada timestamptz, concluida_em timestamptz,
  duracao_min int check (duracao_min between 0 and 600), intensidade int check (intensidade between 1 and 5),
  nota text default '' check (char_length(nota) <= 4000), blocks jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array'),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.routines (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null check (char_length(titulo) <= 200), blocks jsonb not null default '[]' check (jsonb_typeof(blocks) = 'array'),
  intensidade int check (intensidade between 1 and 5), duracao_min int check (duracao_min between 0 and 600),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.weekly_plan (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  dia int not null check (dia between 0 and 6), ordem int not null default 0, titulo text not null check (char_length(titulo) <= 200),
  session_id uuid, routine_id uuid,
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.projects (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  titulo text not null check (char_length(titulo) <= 200), descricao text default '' check (char_length(descricao) <= 4000),
  checklist jsonb not null default '[]' check (jsonb_typeof(checklist) = 'array'),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.checkins (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  quando timestamptz not null default now(), energia int not null check (energia between 1 and 5), conforto int not null check (conforto between 1 and 5),
  humor text default '' check (char_length(humor) <= 80), areas_atencao jsonb not null default '[]', nota text default '' check (char_length(nota) <= 4000),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.journal_entries (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  titulo text default '' check (char_length(titulo) <= 200), texto text not null check (char_length(texto) <= 20000),
  vinculo_tipo text check (vinculo_tipo in ('sessao','asana','conceito')), vinculo_slug text,
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.favorites (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('asana','tecnica','capitulo','lido')), item_slug text not null check (char_length(item_slug) <= 120),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create unique index favorites_ativos_uq on public.favorites (user_id, item_type, item_slug) where deleted_at is null;
create table public.user_files (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  path text not null, mime text, bytes int check (bytes <= 5242880),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);
create table public.sync_log (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  tipo text not null, detalhe text check (char_length(detalhe) <= 500),
  client_id text, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), deleted_at timestamptz
);

-- RLS: user_id = auth.uid() em select/insert/update/delete, sem exceções.
do $$
declare t text;
begin
  foreach t in array array['profiles','goals','sessions','routines','weekly_plan','projects','checkins','journal_entries','favorites','user_files','sync_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))', t||'_sel', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))', t||'_ins', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t||'_upd', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))', t||'_del', t);
    execute format('create index %I on public.%I (user_id, updated_at)', t||'_user_upd', t);
  end loop;
end $$;

-- check-ins são append-only: sem update de conteúdo (só exclusão lógica pelo próprio usuário via delete/RPC de conta).
drop policy checkins_upd on public.checkins;

-- Storage: bucket privado user-files/{user_id}/...
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('user-files', 'user-files', false, 5242880, array['image/webp','image/png','image/jpeg'])
on conflict (id) do nothing;
create policy user_files_sel on storage.objects for select to authenticated using (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy user_files_ins on storage.objects for insert to authenticated with check (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy user_files_upd on storage.objects for update to authenticated using (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy user_files_del on storage.objects for delete to authenticated using (bucket_id = 'user-files' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Excluir conta: apaga o usuário; as tabelas caem em cascata. O Supabase bloqueia DELETE direto em storage.objects,
-- então, se o app passar a guardar arquivos, o cliente deve removê-los pela API de Storage ANTES de chamar esta função.
create or replace function public.excluir_minha_conta() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'não autenticado'; end if;
  delete from auth.users where id = uid;
end $$;
revoke all on function public.excluir_minha_conta() from public, anon;
grant execute on function public.excluir_minha_conta() to authenticated;

-- Keep-alive: consulta leve e pública, sem dados.
create or replace function public.keepalive() returns text language sql stable set search_path = '' as $$ select 'ok'::text $$;
grant execute on function public.keepalive() to anon, authenticated;
