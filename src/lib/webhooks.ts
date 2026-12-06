import { sql } from './db';
import { assertSafeWebhookUrl } from './webhookSafety';

export { assertSafeWebhookUrl, isBlockedIp } from './webhookSafety';

export type OutboundEventType = 'care_followup' | 'task_done' | 'webhook_test';

export type OutboundPayload = {
  source: 'pastor-sam';
  scope: 'personal_desk';
  eventType: OutboundEventType | string;
  ownerSub: string;
  refId?: string | null;
  occurredAt: string;
  meta?: Record<string, unknown>;
};

export type WebhookResult = {
  attempted: boolean;
  ok: boolean;
  statusCode: number | null;
  error: string | null;
  urlHost: string | null;
};

function resolveWebhookUrl(settingsUrl?: string | null): string | null {
  const fromSettings = settingsUrl?.trim() ?? '';
  if (fromSettings) return fromSettings;
  const fromEnv =
    process.env.OUTBOUND_WEBHOOK_URL?.trim() ||
    process.env.DIGEST_WEBHOOK_URL?.trim() ||
    '';
  return fromEnv || null;
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).host;
  } catch {
    return null;
  }
}

/** Fire personal-desk outbound webhook (care/task). Never throws. */
export async function dispatchOutboundWebhook(options: {
  ownerSub: string;
  eventType: OutboundEventType | string;
  refId?: string | null;
  meta?: Record<string, unknown>;
  webhookUrl?: string | null;
}): Promise<WebhookResult> {
  const raw = resolveWebhookUrl(options.webhookUrl);
  if (!raw) {
    return {
      attempted: false,
      ok: false,
      statusCode: null,
      error: null,
      urlHost: null,
    };
  }

  const safe = await assertSafeWebhookUrl(raw);
  if (!safe.ok) {
    return {
      attempted: true,
      ok: false,
      statusCode: null,
      error: safe.error,
      urlHost: hostOf(raw),
    };
  }
  const url = safe.url;

  const payload: OutboundPayload = {
    source: 'pastor-sam',
    scope: 'personal_desk',
    eventType: options.eventType,
    ownerSub: options.ownerSub,
    refId: options.refId ?? null,
    occurredAt: new Date().toISOString(),
    meta: options.meta ?? {},
  };

  const urlHost = hostOf(url);
  let statusCode: number | null = null;
  let ok = false;
  let error: string | null = null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': 'PastorSam-DeskWebhook/1.0',
        'x-pastor-sam-event': String(options.eventType),
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
      redirect: 'error',
    });
    clearTimeout(timer);
    statusCode = res.status;
    ok = res.ok;
    if (!res.ok) error = `http_${res.status}`;
  } catch (err) {
    error = err instanceof Error ? err.message : 'webhook_failed';
  }

  try {
    await sql(
      `insert into webhook_deliveries
         (owner_sub, event_type, target_host, status_code, ok, error, payload)
       values ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        options.ownerSub,
        options.eventType,
        urlHost,
        statusCode,
        ok,
        error,
        JSON.stringify(payload),
      ],
    );
  } catch {
    /* delivery log is best-effort */
  }

  return { attempted: true, ok, statusCode, error, urlHost };
}

export function shouldWebhookEvent(eventType: string): eventType is OutboundEventType {
  return eventType === 'care_followup' || eventType === 'task_done';
}
