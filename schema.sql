create table if not exists public.ea_data (
  coll text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (coll, id)
);

alter table public.ea_data enable row level security;

revoke all on table public.ea_data from anon;
grant select, insert, update, delete on table public.ea_data to authenticated;

drop policy if exists "ea acceso autenticado" on public.ea_data;
create policy "ea acceso autenticado" on public.ea_data
  for all to authenticated
  using (true)
  with check (true);
