-- ============================================================
-- Portal de notícias — estrutura do banco de dados (Supabase)
-- Cole TUDO no Supabase > SQL Editor > New query > Run.
-- Pode rodar de novo sem problema (é idempotente).
-- ============================================================

-- 1) Matérias ------------------------------------------------
create table if not exists public.materias (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  titulo      text not null,
  subtitulo   text not null default '',
  conteudo    text not null default '',
  categoria   text not null default 'brasileirao',
  autor       text not null default 'Redação',
  imagem      text not null default '',
  legenda     text not null default '',
  tags        text[] not null default '{}',
  status      text not null default 'rascunho' check (status in ('rascunho', 'publicado')),
  destaque    boolean not null default false,
  data        timestamptz not null default now(),
  atualizado  timestamptz,
  views       integer not null default 0,
  criado_em   timestamptz not null default now()
);
create index if not exists materias_publicadas_idx on public.materias (status, data desc);
create index if not exists materias_categoria_idx on public.materias (categoria, data desc);

-- 2) Configurações do site (uma linha só) ---------------------
create table if not exists public.config (
  id    int primary key default 1 check (id = 1),
  dados jsonb not null default '{}'::jsonb
);
insert into public.config (id, dados) values (1, '{}'::jsonb) on conflict (id) do nothing;

-- 3) Quem pode escrever: lista de e-mails dos editores --------
create table if not exists public.editores (
  email text primary key
);

create or replace function public.eh_editor()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.editores
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 4) Contador de visualizações (qualquer leitor pode somar +1) -
create or replace function public.incrementar_views(materia_id uuid)
returns void
language sql security definer set search_path = public
as $$
  update public.materias set views = views + 1
  where id = materia_id and status = 'publicado' and data <= now();
$$;

-- 5) Segurança (Row Level Security) ---------------------------
alter table public.materias enable row level security;
alter table public.config   enable row level security;
alter table public.editores enable row level security;

-- Leitores: veem só matérias publicadas e com data já chegada
drop policy if exists "leitura publica" on public.materias;
create policy "leitura publica" on public.materias
  for select to anon, authenticated
  using (status = 'publicado' and data <= now());

-- Editores: veem e alteram tudo (inclusive rascunhos)
drop policy if exists "editores gerenciam materias" on public.materias;
create policy "editores gerenciam materias" on public.materias
  for all to authenticated
  using (public.eh_editor()) with check (public.eh_editor());

drop policy if exists "leitura config" on public.config;
create policy "leitura config" on public.config
  for select to anon, authenticated using (true);

drop policy if exists "editores alteram config" on public.config;
create policy "editores alteram config" on public.config
  for all to authenticated
  using (public.eh_editor()) with check (public.eh_editor());

-- A tabela editores não tem política: ninguém lê/altera pelo site,
-- só você pelo painel do Supabase.

revoke all on function public.incrementar_views(uuid) from public;
grant execute on function public.incrementar_views(uuid) to anon, authenticated;
grant execute on function public.eh_editor() to anon, authenticated;

-- 6) Armazenamento de imagens --------------------------------
insert into storage.buckets (id, name, public)
values ('imagens', 'imagens', true)
on conflict (id) do update set public = true;

drop policy if exists "imagens leitura publica" on storage.objects;
create policy "imagens leitura publica" on storage.objects
  for select to anon, authenticated using (bucket_id = 'imagens');

drop policy if exists "imagens upload editores" on storage.objects;
create policy "imagens upload editores" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'imagens' and public.eh_editor());

drop policy if exists "imagens alteracao editores" on storage.objects;
create policy "imagens alteracao editores" on storage.objects
  for update to authenticated
  using (bucket_id = 'imagens' and public.eh_editor());

drop policy if exists "imagens exclusao editores" on storage.objects;
create policy "imagens exclusao editores" on storage.objects
  for delete to authenticated
  using (bucket_id = 'imagens' and public.eh_editor());

-- ============================================================
-- 7) ÚLTIMO PASSO: cadastre o(s) e-mail(s) de quem pode publicar
--    (troque pelo e-mail que você vai usar para entrar no painel)
-- ============================================================
-- insert into public.editores (email) values ('seu-email@exemplo.com');
