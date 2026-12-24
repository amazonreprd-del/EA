-- Run once in Supabase: SQL Editor > New query > Run.
-- Create accounts only for trusted administrators in Authentication > Users.

create table if not exists public.crt_req (
  id text primary key,
  at timestamptz not null default now(),
  data jsonb not null
);

create table if not exists public.crt_site (
  k text primary key,
  v jsonb not null
);

create table if not exists public.crt_admin (
  k text primary key,
  v jsonb not null
);

alter table public.crt_req enable row level security;
alter table public.crt_site enable row level security;
alter table public.crt_admin enable row level security;

grant select, insert, update, delete on public.crt_req to authenticated;
grant insert on public.crt_req to anon;
grant select on public.crt_site to anon, authenticated;
grant insert, update, delete on public.crt_site to authenticated;
grant select, insert, update, delete on public.crt_admin to authenticated;

drop policy if exists "Admins manage requests" on public.crt_req;
create policy "Admins manage requests" on public.crt_req
  for all to authenticated using (true) with check (true);

drop policy if exists "Visitors submit requests" on public.crt_req;
create policy "Visitors submit requests" on public.crt_req
  for insert to anon with check (jsonb_typeof(data) = 'object');

drop policy if exists "Public can read site content" on public.crt_site;
create policy "Public can read site content" on public.crt_site
  for select to anon, authenticated using (true);

drop policy if exists "Admins manage site content" on public.crt_site;
create policy "Admins manage site content" on public.crt_site
  for all to authenticated using (true) with check (true);

drop policy if exists "Admins manage client data" on public.crt_admin;
create policy "Admins manage client data" on public.crt_admin
  for all to authenticated using (true) with check (true);
