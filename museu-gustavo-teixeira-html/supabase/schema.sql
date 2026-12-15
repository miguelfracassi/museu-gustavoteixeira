create extension if not exists pgcrypto;

create table if not exists public.exposicoes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  image_url text default '',
  photos jsonb default '[]'::jsonb,
  duration_text text default '',
  starts_at date,
  ends_at date,
  author text default '',
  created_at timestamptz default now()
);

create table if not exists public.atividades_culturais (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  image_url text default '',
  photos jsonb default '[]'::jsonb,
  duration_text text default '',
  starts_at date,
  ends_at date,
  author text default '',
  created_at timestamptz default now()
);

create table if not exists public.oficinas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  image_url text default '',
  photos jsonb default '[]'::jsonb,
  duration_text text default '',
  starts_at date,
  ends_at date,
  author text default '',
  created_at timestamptz default now()
);

create table if not exists public.noticias (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  image_url text default '',
  photos jsonb default '[]'::jsonb,
  duration_text text default '',
  starts_at date,
  ends_at date,
  author text default '',
  created_at timestamptz default now()
);

alter table public.exposicoes enable row level security;
alter table public.atividades_culturais enable row level security;
alter table public.oficinas enable row level security;
alter table public.noticias enable row level security;

drop policy if exists "leitura publica exposicoes" on public.exposicoes;
create policy "leitura publica exposicoes" on public.exposicoes for select using (true);

drop policy if exists "leitura publica atividades" on public.atividades_culturais;
create policy "leitura publica atividades" on public.atividades_culturais for select using (true);

drop policy if exists "leitura publica oficinas" on public.oficinas;
create policy "leitura publica oficinas" on public.oficinas for select using (true);

drop policy if exists "leitura publica noticias" on public.noticias;
create policy "leitura publica noticias" on public.noticias for select using (true);

insert into storage.buckets (id, name, public)
values ('museum-media', 'museum-media', true)
on conflict (id) do update set public = true;

create table if not exists public.excursoes_agendadas (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  image_url text default '',
  photos jsonb default '[]'::jsonb,
  duration_text text default '',
  starts_at date,
  ends_at date,
  author text default '',
  created_at timestamptz default now()
);

alter table public.excursoes_agendadas enable row level security;

drop policy if exists "leitura publica excursoes" on public.excursoes_agendadas;
create policy "leitura publica excursoes" on public.excursoes_agendadas for select using (true);

create table if not exists public.contatos (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text default '',
  image_url text default '',
  photos jsonb default '[]'::jsonb,
  duration_text text default '',
  starts_at date,
  ends_at date,
  author text default '',
  created_at timestamptz default now()
);

alter table public.contatos enable row level security;
-- Sem leitura pública: mensagens de contato só aparecem para o funcionário logado.
