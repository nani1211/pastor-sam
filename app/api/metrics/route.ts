import { requireIdentity } from '../../../cursor/identity';
import { SAMPLE_STATE } from '../../../src/data/sample';
import { sql } from '../../../src/lib/db';
import {
  buildPersonalInsights,
  isMetricEventType,
  parseEventRow,
  seedDemoEvents,
  type MetricEvent,
} from '../../../src/lib/metrics';
import {
  dispatchOutboundWebhook,
  shouldWebhookEvent,
} from '../../../src/lib/webhooks';
import type { AppState } from '../../../src/types';

export const dynamic = 'force-dynamic';

type DeskRow = { payload: AppState };
type MetricRow = {
  id: number;
  event_type: string;
  ref_id: string | null;
  meta: Record<string, unknown> | null;
  created_at: string;
};

async function personIdentity(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === 'key') {
    return Response.json({ error: 'person_required' }, { status: 403 });
  }
  return identity;
}

async function loadState(ownerSub: string): Promise<AppState> {
  const rows = await sql<DeskRow>(
    'select payload from desk_state where owner_sub = $1',
    [ownerSub],
  );
  if (rows.length === 0) return structuredClone(SAMPLE_STATE);
  return {
    ...structuredClone(SAMPLE_STATE),
    ...rows[0].payload,
    settings: {
      ...SAMPLE_STATE.settings,
      ...(rows[0].payload.settings ?? {}),
    },
  };
}

async function loadEvents(ownerSub: string): Promise<MetricEvent[]> {
  const rows = await sql<MetricRow>(
    `select id, event_type, ref_id, meta, created_at
     from desk_metrics
     where owner_sub = $1
     order by created_at desc
     limit 200`,
    [ownerSub],
  );
  return rows.map(parseEventRow);
}

async function ensureSeedEvents(ownerSub: string): Promise<MetricEvent[]> {
  const existing = await loadEvents(ownerSub);
  if (existing.length > 0) return existing;

  const seeds = seedDemoEvents();
  for (const event of seeds) {
    await sql(
      `insert into desk_metrics (owner_sub, event_type, ref_id, meta, created_at)
       values ($1, $2, $3, $4::jsonb, $5::timestamptz)`,
      [
        ownerSub,
        event.eventType,
        event.refId ?? null,
        JSON.stringify(event.meta ?? {}),
        event.createdAt,
      ],
    );
  }
  return loadEvents(ownerSub);
}

/** GET — personal insights for the signed-in desk (not church-wide). */
export async function GET(request: Request) {
  const identity = await personIdentity(request);
  if (identity instanceof Response) return identity;

  const state = await loadState(identity.sub);
  const events = await ensureSeedEvents(identity.sub);
  const insights = buildPersonalInsights(state, events);

  return Response.json(
    {
      insights,
      recent: events.slice(0, 12),
      personal: true,
    },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}

/** POST — log one personal activity event. */
export async function POST(request: Request) {
  const identity = await personIdentity(request);
  if (identity instanceof Response) return identity;

  let body: {
    eventType?: string;
    refId?: string;
    meta?: Record<string, unknown>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 });
  }

  const eventType = body.eventType?.trim() ?? '';
  if (!isMetricEventType(eventType)) {
    return Response.json({ error: 'invalid_event_type' }, { status: 400 });
  }

  const rows = await sql<MetricRow>(
    `insert into desk_metrics (owner_sub, event_type, ref_id, meta)
     values ($1, $2, $3, $4::jsonb)
     returning id, event_type, ref_id, meta, created_at`,
    [
      identity.sub,
      eventType,
      body.refId ?? null,
      JSON.stringify(body.meta ?? {}),
    ],
  );

  let webhook = null;
  if (shouldWebhookEvent(eventType)) {
    const desk = await loadState(identity.sub);
    webhook = await dispatchOutboundWebhook({
      ownerSub: identity.sub,
      eventType,
      refId: body.refId ?? null,
      meta: body.meta ?? {},
      webhookUrl: desk.settings.webhookUrl,
    });
  }

  return Response.json(
    { ok: true, event: parseEventRow(rows[0]), webhook },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
