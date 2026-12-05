create table if not exists webhook_deliveries (
  id bigserial primary key,
  owner_sub text not null,
  event_type text not null,
  target_host text,
  status_code integer,
  ok boolean not null default false,
  error text,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists webhook_deliveries_owner_created_idx
  on webhook_deliveries (owner_sub, created_at desc);
