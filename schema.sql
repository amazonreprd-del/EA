-- Pega esto en Supabase: SQL Editor > New query > Run
create table if not exists public.ea_data (
  coll text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz default now(),
  primary key (coll, id)
);

alter table public.ea_data enable row level security;

-- El navegador no accede directamente a la tabla; solo la Edge Function usa service_role.
drop policy if exists "ea acceso autenticado" on public.ea_data;
revoke all on table public.ea_data from public, anon, authenticated;
grant all on table public.ea_data to service_role;
