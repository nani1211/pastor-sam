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
    'On iPhone: Share → Add to Home Screen. On Android Chrome: menu → Install app / Add to Home screen.',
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
      setInstallHint('Install is ready — use your browser’s Install / Add to Home Screen prompt.');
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
      <p className="eyebrow">Setup</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 18px' }}>
        Profile
      </h1>

      <div className="settings-card list-enter">
        <div className="profile-mark">PS</div>
        <div className="field">
          <label htmlFor="display-name">Display name</label>
          <input
            id="display-name"
            value={state.settings.displayName}
            onChange={(e) => updateSettings({ displayName: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="church-name">Congregation</label>
          <input
            id="church-name"
            value={state.settings.churchName}
            onChange={(e) => updateSettings({ churchName: e.target.value })}
          />
        </div>
        <div className="field">
          <label htmlFor="weekly-focus">Weekly focus</label>
          <textarea
            id="weekly-focus"
            value={state.settings.weeklyFocus}
            onChange={(e) => updateSettings({ weeklyFocus: e.target.value })}
            placeholder="What deserves your attention this week?"
          />
        </div>
        <div className="field">
          <label htmlFor="theme">Theme</label>
          <select
            id="theme"
            value={state.settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
          >
            <option value="light">Light alabaster</option>
            <option value="warm">Warmer stone</option>
            <option value="system">Follow system (light bias)</option>
          </select>
        </div>

        <div className="field">
          <label>Daily reminders</label>
          <p className="field-help" style={{ marginBottom: 10 }}>
            Gentle browser alerts when care follow-ups or tasks are due today.
            {notifState === 'granted'
              ? ' Notifications are on.'
              : notifState === 'denied'
                ? ' Notifications are blocked in the browser — allow them for this site to get pings.'
                : notifState === 'unsupported'
                  ? ' This browser doesn’t support notifications.'
                  : ''}
          </p>
          <div className="card-actions" style={{ marginTop: 0, paddingTop: 0, borderTop: 'none' }}>
            <button
              className="cta"
              type="button"
              onClick={() => void enableReminders()}
            >
              Turn on reminders
            </button>
            <button
              className="cta secondary"
              type="button"
              onClick={() => updateSettings({ remindersEnabled: false })}
            >
              Pause reminders
            </button>
          </div>
          <p className="meta" style={{ marginTop: 8 }}>
            Status: {state.settings.remindersEnabled ? 'enabled' : 'paused'}
          </p>
        </div>

        <div className="field">
          <label>Add to Home Screen</label>
          <p className="field-help">{installHint}</p>
        </div>

        <button className="cta secondary" type="button" onClick={resetSample}>
          Reset sample data
        </button>
        <p className="sample-note">
          Pastor Sam keeps notes on this device only. No church CMS — a personal daily tool.
        </p>
      </div>
    </div>
  );
}
