import type { StoreApi } from '../hooks/useStore';
import type { ThemePreference } from '../types';

type Props = { store: StoreApi };

export function SettingsPage({ store }: Props) {
  const { state, updateSettings, resetSample } = store;

  return (
    <div className="page">
      <p className="hero-kicker" style={{ color: 'var(--sage)' }}>Settings</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--forest)', margin: '0 0 18px' }}>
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
          <label htmlFor="church-name">Congregation label</label>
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
          />
        </div>
        <div className="field">
          <label htmlFor="theme">Theme preference</label>
          <select
            id="theme"
            value={state.settings.theme}
            onChange={(e) => updateSettings({ theme: e.target.value as ThemePreference })}
          >
            <option value="light">Light parchment</option>
            <option value="warm">Warmer parchment</option>
            <option value="system">Follow system (light bias)</option>
          </select>
        </div>

        <button className="cta secondary" type="button" onClick={resetSample}>
          Reset sample data
        </button>
        <p className="sample-note">
          Pastor Sam keeps notes on this device only. No church CMS, no public site — a personal daily tool.
        </p>
      </div>
    </div>
  );
}
