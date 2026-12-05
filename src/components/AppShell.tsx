import type { ReactNode } from 'react';
import {
  IconBook,
  IconCalendar,
  IconCheck,
  IconFlame,
  IconHeart,
  IconHome,
  IconSettings,
} from './Icons';

export type PageId =
  | 'today'
  | 'sermons'
  | 'care'
  | 'calendar'
  | 'prayer'
  | 'tasks'
  | 'settings';

const NAV: { id: PageId; label: string; icon: ReactNode }[] = [
  { id: 'today', label: 'Today', icon: <IconHome /> },
  { id: 'sermons', label: 'Sermon', icon: <IconBook /> },
  { id: 'care', label: 'Care', icon: <IconHeart /> },
  { id: 'calendar', label: 'Week', icon: <IconCalendar /> },
  { id: 'prayer', label: 'Prayer', icon: <IconFlame /> },
  { id: 'tasks', label: 'Tasks', icon: <IconCheck /> },
];

type Props = {
  page: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
};

export function AppShell({ page, onNavigate, children }: Props) {
  return (
    <div className="app-shell">
      <aside className="side-nav" aria-label="Primary">
        <p className="side-brand">Pastor Sam</p>
        {NAV.map((item) => (
          <button
            key={item.id}
            className={`nav-btn${page === item.id ? ' active' : ''}`}
            onClick={() => onNavigate(item.id)}
            aria-current={page === item.id ? 'page' : undefined}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
        <button
          className={`nav-btn${page === 'settings' ? ' active' : ''}`}
          onClick={() => onNavigate('settings')}
          aria-current={page === 'settings' ? 'page' : undefined}
          style={{ marginTop: 'auto' }}
        >
          <IconSettings />
          Settings
        </button>
      </aside>

      <main>{children}</main>

      <nav className="bottom-nav" aria-label="Primary">
        {NAV.map((item) => (
          <button
            key={item.id}
            className={`nav-btn${page === item.id ? ' active' : ''}`}
            onClick={() => onNavigate(item.id)}
            aria-current={page === item.id ? 'page' : undefined}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
