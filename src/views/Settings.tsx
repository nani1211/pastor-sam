import { useEffect, useState } from 'react';
import { PersonalRhythm } from '../components/PersonalRhythm';
import type { StoreApi, SyncStatus } from '../hooks/useStore';
import type { ThemePreference } from '../types';

type Props = { store: StoreApi };

function syncLabel(status: SyncStatus, cloudReady: boolean) {
  if (!cloudReady) return 'On this device only (cloud not reached)';
  if (status === 'loading') return 'Checking cloud…';
  if (status === 'saving') return 'Saving to your cloud desk…';
  if (status === 'synced') return 'Saved to your cloud desk';
  if (status === 'error') return 'Couldn’t reach the cloud — still saved here';
  return 'On this device';
}

export function SettingsPage({ store }: Props) {
  const { state, updateSettings, resetSample, syncStatus, cloudReady, viewerName, syncNow } =
    store;
  const [notifState, setNotifState] = useState<NotificationPermission | 'unsupported'>(
    'default',
  );
  const [installHint, setInstallHint] = useState(
    'iPhone: tap Share, then Add to Home Screen. Android: browser menu → Install app.',
  );

  useEffect(() => {
    if (!('Notification' in window)) {
      setNotifState('unsupported');
      return;
    }
    setNotifState(Notification.permission);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallHint('Your browser is ready — use Install / Add to Home Screen when it asks.');
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  async function enableReminders() {
    updateSettings({ remindersEnabled: true });
    if (!('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifState(perm);
  }

  return (
    <div className="page">
      <p className="eyebrow">You</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 18px' }}>
        A few preferences
      </h1>

      <div className="settings-card list-enter">
        <div className="profile-mark">
          <img
            src="/app-icon.jpg"
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 16 }}
          />
        </div>

        <div className="status-strip" style={{ marginBottom: 16 }}>
          <span className={`status-pill ${cloudReady && syncStatus === 'synced' ? 'calm' : 'meta'}`}>
            {syncLabel(syncStatus, cloudReady)}
          </span>
          {viewerName && <span className="status-pill meta">{viewerName}</span>}
        </div>

        <div className="field">
          <label htmlFor="display-name">What to call you</label>
          <input
            id="display-name"
            value={state.settings.displayName}
            onChange={(e) => updateSettings({ displayName: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="church-name">Your congregation</label>
          <input
            id="church-name"
            value={state.settings.churchName}
            onChange={(e) => updateSettings({ churchName: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="weekly-focus">This week’s focus</label>
          <textarea
            id="weekly-focus"
            value={state.settings.weeklyFocus}
            onChange={(e) => updateSettings({ weeklyFocus: e.target.value })}
            placeholder="One or two things that can’t wait…"
          />
        </div>
        <div className="field">
          <label htmlFor="theme">Look</label>
          <select
            id="theme"
            value={state.settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
          >
            <option value="light">Morning linen</option>
            <option value="warm">Lamp-warm</option>
            <option value="system">Match the phone</option>
          </select>
        </div>

        <div className="field">
          <label>Cloud desk</label>
          <p className="field-help" style={{ marginBottom: 10 }}>
            When published as a private Cursor app, your notes follow you across devices.
            Locally you get a simulated sign-in and an in-memory database.
          </p>
          <button className="cta secondary" type="button" onClick={() => void syncNow()}>
            Save to cloud now
          </button>
        </div>

        <PersonalRhythm state={state} />

        <div className="field" style={{ marginTop: 22 }}>
          <label>Morning brief</label>
          <p className="field-help" style={{ marginBottom: 10 }}>
            A personal digest of overdue care, today’s focus, and what’s due — on Home,
            with an optional email draft. Not a church-wide mailing.
          </p>
          <div className="card-actions" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
            <button
              className="cta"
              type="button"
              onClick={() => updateSettings({ digestsEnabled: true })}
            >
              Show the brief
            </button>
            <button
              className="cta secondary"
              type="button"
              onClick={() => updateSettings({ digestsEnabled: false })}
            >
              Hide it
            </button>
          </div>
          <div className="field" style={{ marginTop: 14, marginBottom: 0 }}>
            <label htmlFor="digest-hour">Preferred morning hour</label>
            <select
              id="digest-hour"
              value={state.settings.morningDigestHour ?? 6}
              onChange={(e) =>
                updateSettings({ morningDigestHour: Number(e.target.value) })
              }
            >
              {Array.from({ length: 12 }, (_, i) => i + 5).map((h) => (
                <option key={h} value={h}>
                  {h > 12 ? `${h - 12} PM` : h === 12 ? '12 PM' : `${h} AM`}
                </option>
              ))}
            </select>
          </div>
          <div className="field" style={{ marginTop: 14, marginBottom: 0 }}>
            <label htmlFor="digest-email">Email for drafts (optional)</label>
            <input
              id="digest-email"
              type="email"
              placeholder="you@example.com"
              value={state.settings.digestEmail ?? ''}
              onChange={(e) => updateSettings({ digestEmail: e.target.value })}
            />
            <p className="field-help" style={{ marginTop: 8 }}>
              Opens your mail app with the brief filled in. Set DIGEST_WEBHOOK_URL on the
              server later if you want automatic delivery.
            </p>
          </div>
          <p className="meta" style={{ marginTop: 8 }}>
            {state.settings.digestsEnabled !== false ? 'Brief on' : 'Brief hidden'}
          </p>
        </div>

        <div className="field">
          <label>Outbound webhook</label>
          <p className="field-help" style={{ marginBottom: 10 }}>
            Ping your own automation when you log a care follow-up or finish a task.
            Personal desk only — not a church feed.
          </p>
          <input
            id="webhook-url"
            type="url"
            placeholder="https://example.com/hooks/pastor-sam"
            value={state.settings.webhookUrl ?? ''}
            onChange={(e) => updateSettings({ webhookUrl: e.target.value })}
          />
          <div className="card-actions" style={{ marginTop: 10, paddingTop: 0, borderTop: 'none' }}>
            <button
              className="cta secondary"
              type="button"
              onClick={() => {
                void fetch('/api/webhooks/test', {
                  method: 'POST',
                  credentials: 'same-origin',
                  headers: { 'content-type': 'application/json' },
                  body: JSON.stringify({
                    webhookUrl: state.settings.webhookUrl || undefined,
                  }),
                })
                  .then(async (r) => {
                    const data = (await r.json()) as {
                      ok?: boolean;
                      error?: string;
                      delivery?: { statusCode?: number | null };
                    };
                    if (!r.ok || !data.ok) {
                      window.alert(
                        data.error === 'no_webhook_url'
                          ? 'Add a webhook URL first (or set OUTBOUND_WEBHOOK_URL).'
                          : `Webhook test didn’t land${data.delivery?.statusCode ? ` (HTTP ${data.delivery.statusCode})` : ''}.`,
                      );
                      return;
                    }
                    window.alert('Test ping sent.');
                  })
                  .catch(() => window.alert('Couldn’t reach the webhook test.'));
              }}
            >
              Send test ping
            </button>
          </div>
        </div>

        <div className="field">
          <label>Optional AI helpers</label>
          <p className="field-help" style={{ marginBottom: 10 }}>
            Small sermon outline and care-note helpers. Local suggestions always work;
            set OPENAI_API_KEY for model help. Never auto-writes your desk.
          </p>
          <div className="card-actions" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
            <button
              className="cta"
              type="button"
              onClick={() => updateSettings({ aiHelpersEnabled: true })}
            >
              Show helpers
            </button>
            <button
              className="cta secondary"
              type="button"
              onClick={() => updateSettings({ aiHelpersEnabled: false })}
            >
              Hide helpers
            </button>
          </div>
          <p className="meta" style={{ marginTop: 8 }}>
            {state.settings.aiHelpersEnabled !== false ? 'Helpers on' : 'Helpers hidden'}
          </p>
        </div>

        <div className="field">
          <label>Nudges</label>
          <p className="field-help" style={{ marginBottom: 10 }}>
            A quiet alert when someone is due a call or a task is sitting there.
            {notifState === 'granted'
              ? ' You’re set.'
              : notifState === 'denied'
                ? ' Alerts are blocked — turn them on for this site in the browser.'
                : notifState === 'unsupported'
                  ? ' This browser won’t do alerts.'
                  : ''}
          </p>
          <div className="card-actions" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
            <button className="cta" type="button" onClick={() => void enableReminders()}>
              Turn nudges on
            </button>
            <button
              className="cta secondary"
              type="button"
              onClick={() => updateSettings({ remindersEnabled: false })}
            >
              Pause them
            </button>
          </div>
          <p className="meta" style={{ marginTop: 8 }}>
            {state.settings.remindersEnabled ? 'Nudges on' : 'Nudges paused'}
          </p>
        </div>

        <div className="field">
          <label>Put it on your home screen</label>
          <p className="field-help">{installHint}</p>
        </div>

        <button className="cta secondary" type="button" onClick={resetSample}>
          Start over with sample week
        </button>
        <p className="sample-note">
          Care notes stay private to your signed-in desk. This isn’t the church website.
        </p>
      </div>
    </div>
  );
}
