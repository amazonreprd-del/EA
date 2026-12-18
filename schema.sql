-- Pega esto en Supabase: SQL Editor > New query > Run
create table if not exists ea_data (
  coll text not null,
  id text not null,
  data jsonb not null,
  updated_at timestamptz default now(),
  primary key (coll, id)
);

alter table ea_data enable row level security;

-- Solo la cuenta de la empresa (usuario autenticado) puede leer y escribir
create policy "ea acceso autenticado" on ea_data
  for all to authenticated using (true) with check (true);
