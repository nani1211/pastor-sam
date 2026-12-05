import { Settings } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AppShell, type PageId } from './components/AppShell';
import { useReminders } from './hooks/useReminders';
import { useStore } from './hooks/useStore';
import { appDayIso } from './lib/dates';
import { CalendarPage } from './views/Calendar';
import { CarePage } from './views/Care';
import { PrayerPage } from './views/Prayer';
import { SermonsPage } from './views/Sermons';
import { SettingsPage } from './views/Settings';
import { TasksPage } from './views/Tasks';
import { TodayPage } from './views/Today';

function resolveTheme(theme: string) {
  if (theme === 'warm') return 'warm';
  return 'light';
}

export default function App() {
  const store = useStore();
  const [page, setPage] = useState<PageId>('today');
  const careDueCount = useMemo(() => {
    const day = appDayIso();
    return store.state.care.filter((c) => c.nextFollowUp <= day).length;
  }, [store.state.care]);

  useEffect(() => {
    document.documentElement.dataset.theme = resolveTheme(store.state.settings.theme);
  }, [store.state.settings.theme]);

  useReminders(store.state);

  let content = <TodayPage store={store} onNavigate={setPage} />;
  if (page === 'sermons') content = <SermonsPage store={store} />;
  if (page === 'care') content = <CarePage store={store} />;
  if (page === 'calendar') content = <CalendarPage store={store} />;
  if (page === 'prayer') content = <PrayerPage store={store} />;
  if (page === 'tasks') content = <TasksPage store={store} />;
  if (page === 'settings') content = <SettingsPage store={store} />;

  return (
    <AppShell page={page} onNavigate={setPage} careDueCount={careDueCount}>
      <div key={page}>{content}</div>
      {page !== 'settings' && (
        <button
          className={`settings-fab${page === 'today' ? ' on-hero' : ''}`}
          aria-label="Open settings"
          onClick={() => setPage('settings')}
        >
          <Settings size={16} strokeWidth={1.75} aria-hidden />
        </button>
      )}
    </AppShell>
  );
}
