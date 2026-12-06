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

/** Primary phone tabs — Settings lives in the bar too; Prayer/Tasks via Jump in + side nav. */
const BOTTOM_NAV: { id: PageId; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', Icon: Home },
  { id: 'care', label: 'Care', Icon: Heart },
  { id: 'sermons', label: 'Sermon', Icon: BookOpen },
  { id: 'calendar', label: 'Week', Icon: CalendarDays },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const SIDE_NAV: { id: PageId; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', Icon: Home },
  { id: 'sermons', label: 'Sermon', Icon: BookOpen },
  { id: 'care', label: 'Care', Icon: Heart },
  { id: 'calendar', label: 'Week', Icon: CalendarDays },
  { id: 'prayer', label: 'Prayer', Icon: Flame },
  { id: 'tasks', label: 'Tasks', Icon: CheckCircle2 },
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
        <p className="eyebrow side-eyebrow">My desk</p>
        {SIDE_NAV.map((item) => {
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
        {BOTTOM_NAV.map((item) => {
          const active = page === item.id;
          return (
            <button
              key={item.id}
              className={`nav-btn${active ? ' active' : ''}`}
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-icon-wrap">
                <item.Icon size={18} strokeWidth={1.75} aria-hidden />
                {item.id === 'care' && careDueCount > 0 && (
                  <span className="nav-count mobile">{careDueCount}</span>
                )}
              </span>
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
