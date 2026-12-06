import { requireIdentity } from '../../../../cursor/identity';
import { SAMPLE_STATE } from '../../../../src/data/sample';
import { assistCareSummary, assistSermonOutline } from '../../../../src/lib/aiAssist';
import { sql } from '../../../../src/lib/db';
import { checkRateLimit } from '../../../../src/lib/rateLimit';
import type { AppState, CarePerson, Sermon } from '../../../../src/types';

export const dynamic = 'force-dynamic';

type DeskRow = { payload: AppState };

/** Cap model-backed assist calls per person (also covers local fallbacks). */
const AI_ASSIST_LIMIT = 20;
const AI_ASSIST_WINDOW_MS = 60 * 60 * 1000;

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

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === 'key') {
    return Response.json({ error: 'person_required' }, { status: 403 });
  }

  const rate = checkRateLimit(`ai-assist:${identity.sub}`, {
    limit: AI_ASSIST_LIMIT,
    windowMs: AI_ASSIST_WINDOW_MS,
  });
  if (!rate.ok) {
    return Response.json(
      { error: 'rate_limited', retryAfterSec: rate.retryAfterSec },
      {
        status: 429,
        headers: {
          'retry-after': String(rate.retryAfterSec),
          'cache-control': 'private, no-store',
        },
      },
    );
  }

  let body: {
    kind?: string;
    sermonId?: string;
    careId?: string;
    sermon?: Partial<Sermon>;
    care?: Partial<CarePerson>;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ error: 'invalid_json' }, { status: 400 });
  }

  const state = await loadState(identity.sub);

  if (body.kind === 'sermon_outline') {
    const sermon =
      state.sermons.find((s) => s.id === body.sermonId) ||
      (body.sermon as Sermon | undefined);
    if (!sermon?.title) {
      return Response.json({ error: 'sermon_required' }, { status: 400 });
    }
    const result = await assistSermonOutline({
      title: sermon.title,
      series: sermon.series ?? '',
      scripture: sermon.scripture ?? [],
      outline: sermon.outline ?? [],
      draftSections: sermon.draftSections ?? [],
    });
    return Response.json(
      { ok: true, ...result },
      { headers: { 'cache-control': 'private, no-store' } },
    );
  }

  if (body.kind === 'care_summary') {
    const person =
      state.care.find((c) => c.id === body.careId) ||
      (body.care as CarePerson | undefined);
    if (!person?.name) {
      return Response.json({ error: 'care_required' }, { status: 400 });
    }
    const result = await assistCareSummary({
      name: person.name,
      situation: person.situation ?? '',
      notes: person.notes ?? '',
      kind: person.kind ?? 'note',
      priority: person.priority ?? 'medium',
      lastContact: person.lastContact ?? '',
    });
    return Response.json(
      { ok: true, ...result },
      { headers: { 'cache-control': 'private, no-store' } },
    );
  }

  return Response.json({ error: 'invalid_kind' }, { status: 400 });
}
