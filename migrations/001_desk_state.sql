create table if not exists desk_state (
  owner_sub text primary key,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists desk_state_updated_at_idx on desk_state (updated_at desc);
