import { requireIdentity } from '../../../cursor/identity';
import { buildMorningDigest, appTodayIso } from '../../../src/lib/digest';
import { sql } from '../../../src/lib/db';
import { assertSafeWebhookUrl } from '../../../src/lib/webhookSafety';
import type { AppState } from '../../../src/types';
import { SAMPLE_STATE } from '../../../src/data/sample';

export const dynamic = 'force-dynamic';

type DeskRow = { payload: AppState };
type DigestRow = {
  payload: ReturnType<typeof buildMorningDigest>;
  channel: string;
  emailed_at: string | null;
  created_at: string;
};

async function loadState(ownerSub: string): Promise<AppState> {
  const rows = await sql<DeskRow>(
    'select payload from desk_state where owner_sub = $1',
    [ownerSub],
  );
  if (rows.length === 0) return structuredClone(SAMPLE_STATE);
  return { ...structuredClone(SAMPLE_STATE), ...rows[0].payload };
}

async function personIdentity(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === 'key') {
    return Response.json({ error: 'person_required' }, { status: 403 });
  }
  return identity;
}

/** GET — today’s morning brief (builds from desk; returns stored copy if present). */
export async function GET(request: Request) {
  const identity = await personIdentity(request);
  if (identity instanceof Response) return identity;

  const date = appTodayIso();
  const stored = await sql<DigestRow>(
    `select payload, channel, emailed_at, created_at
     from care_digests
     where owner_sub = $1 and digest_date = $2::date`,
    [identity.sub, date],
  );

  if (stored.length > 0) {
    return Response.json(
      {
        digest: stored[0].payload,
        stored: true,
        channel: stored[0].channel,
        emailedAt: stored[0].emailed_at,
        createdAt: stored[0].created_at,
      },
      { headers: { 'cache-control': 'private, no-store' } },
    );
  }

  const state = await loadState(identity.sub);
  const digest = buildMorningDigest(state);

  return Response.json(
    { digest, stored: false, channel: null, emailedAt: null, createdAt: null },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}

/**
 * POST — persist today’s digest (idempotent).
 * Body: { channel?: 'in_app' | 'email' | 'both', markEmailed?: boolean }
 * Optional DIGEST_WEBHOOK_URL posts the payload for downstream email.
 */
export async function POST(request: Request) {
  const identity = await personIdentity(request);
  if (identity instanceof Response) return identity;

  let body: { channel?: string; markEmailed?: boolean } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const channel =
    body.channel === 'email' || body.channel === 'both' ? body.channel : 'in_app';
  const state = await loadState(identity.sub);
  const digest = buildMorningDigest(state);
  const markEmailed = body.markEmailed === true || channel === 'email' || channel === 'both';

  const rows = await sql<DigestRow>(
    `insert into care_digests (owner_sub, digest_date, payload, channel, emailed_at)
     values ($1, $2::date, $3::jsonb, $4, case when $5 then now() else null end)
     on conflict (owner_sub, digest_date) do update
       set payload = excluded.payload,
           channel = excluded.channel,
           emailed_at = coalesce(care_digests.emailed_at, excluded.emailed_at)
     returning payload, channel, emailed_at, created_at`,
    [identity.sub, digest.date, JSON.stringify(digest), channel, markEmailed],
  );

  const webhook = process.env.DIGEST_WEBHOOK_URL?.trim();
  let webhookOk: boolean | null = null;
  if (webhook && (channel === 'email' || channel === 'both')) {
    const safe = await assertSafeWebhookUrl(webhook);
    if (!safe.ok) {
      webhookOk = false;
    } else {
      try {
        const res = await fetch(safe.url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            to: identity.email,
            subject: digest.subject,
            text: digest.plainText,
            digest,
            ownerSub: identity.sub,
          }),
          redirect: 'error',
        });
        webhookOk = res.ok;
      } catch {
        webhookOk = false;
      }
    }
  }

  return Response.json(
    {
      ok: true,
      digest: rows[0]?.payload ?? digest,
      channel: rows[0]?.channel ?? channel,
      emailedAt: rows[0]?.emailed_at ?? null,
      webhookOk,
      mailtoHint: identity.email || null,
    },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
