import { requireIdentity } from '../../../cursor/identity';
import { sql } from '../../../src/lib/db';
import type { AppState } from '../../../src/types';

export const dynamic = 'force-dynamic';

type DeskRow = {
  payload: AppState;
  updated_at: string;
};

export async function GET(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === 'key') {
    return Response.json({ error: 'person_required' }, { status: 403 });
  }

  const rows = await sql<DeskRow>(
    'select payload, updated_at from desk_state where owner_sub = $1',
    [identity.sub],
  );

  if (rows.length === 0) {
    return Response.json(
      { state: null, updatedAt: null, ownerName: identity.name || 'Pastor Sam' },
      { headers: { 'cache-control': 'private, no-store' } },
    );
  }

  return Response.json(
    {
      state: rows[0].payload,
      updatedAt: rows[0].updated_at,
      ownerName: identity.name || 'Pastor Sam',
    },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}

export async function PUT(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === 'key') {
    return Response.json({ error: 'person_required' }, { status: 403 });
  }

  let body: { state?: AppState };
  try {
    body = (await request.json()) as { state?: AppState };
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (!body.state || typeof body.state !== 'object') {
    return Response.json({ error: 'state_required' }, { status: 400 });
  }

  const rows = await sql<DeskRow>(
    `insert into desk_state (owner_sub, payload, updated_at)
     values ($1, $2::jsonb, now())
     on conflict (owner_sub) do update
       set payload = excluded.payload,
           updated_at = now()
     returning payload, updated_at`,
    [identity.sub, JSON.stringify(body.state)],
  );

  return Response.json(
    { ok: true, updatedAt: rows[0]?.updated_at ?? null },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
