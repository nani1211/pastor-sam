create table if not exists desk_metrics (
  id bigserial primary key,
  owner_sub text not null,
  event_type text not null,
  ref_id text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists desk_metrics_owner_created_idx
  on desk_metrics (owner_sub, created_at desc);

create index if not exists desk_metrics_owner_type_idx
  on desk_metrics (owner_sub, event_type, created_at desc);
