import { requireIdentity } from '../../../../cursor/identity';
import { SAMPLE_STATE } from '../../../../src/data/sample';
import { sql } from '../../../../src/lib/db';
import { dispatchOutboundWebhook } from '../../../../src/lib/webhooks';
import type { AppState } from '../../../../src/types';

export const dynamic = 'force-dynamic';

type DeskRow = { payload: AppState };

export async function POST(request: Request) {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === 'key') {
    return Response.json({ error: 'person_required' }, { status: 403 });
  }

  let body: { webhookUrl?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    body = {};
  }

  const rows = await sql<DeskRow>(
    'select payload from desk_state where owner_sub = $1',
    [identity.sub],
  );
  const settingsUrl =
    body.webhookUrl?.trim() ||
    rows[0]?.payload?.settings?.webhookUrl ||
    SAMPLE_STATE.settings.webhookUrl ||
    '';

  const result = await dispatchOutboundWebhook({
    ownerSub: identity.sub,
    eventType: 'webhook_test',
    refId: null,
    meta: { message: 'Pastor Sam personal desk test ping' },
    webhookUrl: settingsUrl,
  });

  if (!result.attempted) {
    return Response.json(
      {
        ok: false,
        error: 'no_webhook_url',
        hint: 'Set a webhook URL in Settings or OUTBOUND_WEBHOOK_URL.',
      },
      { status: 400 },
    );
  }

  if (
    result.error === 'https_required' ||
    result.error === 'private_ip_blocked' ||
    result.error === 'host_blocked' ||
    result.error === 'host_not_allowlisted' ||
    result.error === 'port_forbidden' ||
    result.error === 'credentials_forbidden' ||
    result.error === 'invalid_url' ||
    result.error === 'invalid_host' ||
    result.error === 'dns_failed'
  ) {
    return Response.json(
      {
        ok: false,
        error: result.error,
        hint: 'Webhook URLs must be HTTPS to a public host (no private or metadata addresses).',
        delivery: result,
      },
      { status: 400 },
    );
  }

  return Response.json(
    { ok: result.ok, delivery: result },
    { headers: { 'cache-control': 'private, no-store' } },
  );
}
