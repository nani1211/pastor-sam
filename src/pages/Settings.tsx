import { useEffect, useState } from 'react';
import type { StoreApi } from '../hooks/useStore';
import type { ThemePreference } from '../types';

type Props = { store: StoreApi };

export function SettingsPage({ store }: Props) {
  const { state, updateSettings, resetSample } = store;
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
            <option value="light">Soft light</option>
            <option value="warm">A bit warmer</option>
            <option value="system">Match the phone</option>
          </select>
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
          Everything stays on this device. It’s your desk — not the church’s website.
        </p>
      </div>
    </div>
  );
}
