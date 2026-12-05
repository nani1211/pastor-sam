import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Flame,
  Heart,
  Home,
  Settings,
} from 'lucide-react';
import type { ReactNode } from 'react';

export type PageId =
  | 'today'
  | 'sermons'
  | 'care'
  | 'calendar'
  | 'prayer'
  | 'tasks'
  | 'settings';

const NAV: { id: PageId; label: string; Icon: LucideIcon; group: string }[] = [
  { id: 'today', label: 'Today', Icon: Home, group: 'desk' },
  { id: 'sermons', label: 'Sermon', Icon: BookOpen, group: 'desk' },
  { id: 'care', label: 'Care', Icon: Heart, group: 'desk' },
  { id: 'calendar', label: 'Week', Icon: CalendarDays, group: 'desk' },
  { id: 'prayer', label: 'Prayer', Icon: Flame, group: 'habits' },
  { id: 'tasks', label: 'Tasks', Icon: CheckCircle2, group: 'habits' },
];

type Props = {
  page: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
  careDueCount?: number;
};

export function AppShell({ page, onNavigate, children, careDueCount = 0 }: Props) {
  return (
    <div className="app-shell">
      <aside className="side-nav" aria-label="Primary">
        <p className="side-brand">Pastor Sam</p>
        <p className="eyebrow side-eyebrow">Ministry desk</p>
        {NAV.map((item) => {
          const active = page === item.id;
          return (
            <button
              key={item.id}
              className={`nav-btn${active ? ' active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <item.Icon size={16} strokeWidth={1.75} aria-hidden />
              {item.label}
              {item.id === 'care' && careDueCount > 0 && (
                <span className="nav-count">{careDueCount}</span>
              )}
            </button>
          );
        })}
        <button
          className={`nav-btn${page === 'settings' ? ' active' : ''}`}
          onClick={() => onNavigate('settings')}
          aria-current={page === 'settings' ? 'page' : undefined}
          style={{ marginTop: 'auto' }}
        >
          <Settings size={16} strokeWidth={1.75} aria-hidden />
          Settings
        </button>
      </aside>

      <main>{children}</main>

      <nav className="bottom-nav" aria-label="Primary">
        {NAV.map((item) => {
          const active = page === item.id;
          return (
            <button
              key={item.id}
              className={`nav-btn${active ? ' active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <item.Icon size={16} strokeWidth={1.75} aria-hidden />
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
