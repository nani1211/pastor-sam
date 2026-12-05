create table if not exists care_digests (
  id bigserial primary key,
  owner_sub text not null,
  digest_date date not null,
  payload jsonb not null,
  channel text not null default 'in_app',
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (owner_sub, digest_date)
);

create index if not exists care_digests_owner_date_idx
  on care_digests (owner_sub, digest_date desc);
