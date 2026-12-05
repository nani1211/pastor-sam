import { useEffect, useState } from 'react';
import { AppShell, type PageId } from './components/AppShell';
import { useStore } from './hooks/useStore';
import { CalendarPage } from './pages/Calendar';
import { CarePage } from './pages/Care';
import { PrayerPage } from './pages/Prayer';
import { SermonsPage } from './pages/Sermons';
import { SettingsPage } from './pages/Settings';
import { TasksPage } from './pages/Tasks';
import { TodayPage } from './pages/Today';

function resolveTheme(theme: string) {
  if (theme === 'warm') return 'warm';
  return 'light';
}

export default function App() {
  const store = useStore();
  const [page, setPage] = useState<PageId>('today');

  useEffect(() => {
    document.documentElement.dataset.theme = resolveTheme(store.state.settings.theme);
  }, [store.state.settings.theme]);

  let content = <TodayPage store={store} onNavigate={setPage} />;
  if (page === 'sermons') content = <SermonsPage store={store} />;
  if (page === 'care') content = <CarePage store={store} />;
  if (page === 'calendar') content = <CalendarPage store={store} />;
  if (page === 'prayer') content = <PrayerPage store={store} />;
  if (page === 'tasks') content = <TasksPage store={store} />;
  if (page === 'settings') content = <SettingsPage store={store} />;

  return (
    <AppShell page={page} onNavigate={setPage}>
      <div key={page}>{content}</div>
      {page !== 'settings' && (
        <button
          aria-label="Open settings"
          onClick={() => setPage('settings')}
          style={{
            position: 'fixed',
            top: 14,
            right: 14,
            zIndex: 30,
            width: 40,
            height: 40,
            borderRadius: 12,
            border: '1px solid var(--line)',
            background: page === 'today' ? 'rgba(255,248,235,0.18)' : 'rgba(251,247,240,0.9)',
            color: page === 'today' ? 'var(--parchment)' : 'var(--forest)',
            display: 'grid',
            placeItems: 'center',
            backdropFilter: 'blur(8px)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M12 3.5v2.2M12 18.3v2.2M4.9 6.5l1.6 1.5M17.5 16l1.6 1.5M3.5 12h2.2M18.3 12h2.2M4.9 17.5l1.6-1.5M17.5 8l1.6-1.5"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        </button>
      )}
    </AppShell>
  );
}
