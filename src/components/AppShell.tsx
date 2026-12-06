import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Flame,
  Heart,
  Home,
  MoreHorizontal,
  Settings,
  X,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';

export type PageId =
  | 'today'
  | 'sermons'
  | 'care'
  | 'calendar'
  | 'prayer'
  | 'tasks'
  | 'settings';

const BOTTOM_NAV: { id: PageId; label: string; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', Icon: Home },
  { id: 'care', label: 'Care', Icon: Heart },
  { id: 'sermons', label: 'Sermon', Icon: BookOpen },
  { id: 'calendar', label: 'Week', Icon: CalendarDays },
];

const MORE_ITEMS: { id: PageId; label: string; hint: string; Icon: LucideIcon }[] = [
  { id: 'prayer', label: 'Prayer & reading', hint: 'Streak and the list you hold', Icon: Flame },
  { id: 'tasks', label: 'Tasks', hint: 'The little things still open', Icon: CheckCircle2 },
  { id: 'settings', label: 'Settings', hint: 'Name, brief, sync, helpers', Icon: Settings },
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
  const [moreOpen, setMoreOpen] = useState(false);
  const morePath = page === 'prayer' || page === 'tasks' || page === 'settings';
  const moreCurrent = MORE_ITEMS.find((item) => item.id === page);

  function go(id: PageId) {
    setMoreOpen(false);
    onNavigate(id);
  }

  return (
    <div className="app-shell">
      <aside className="side-nav" aria-label="Primary">
        <p className="side-brand">Pastor Sam</p>
        <p className="side-tag">My desk</p>
        {SIDE_NAV.map((item) => {
          const active = page === item.id;
          return (
            <button
              key={item.id}
              className={`nav-btn${active ? ' active' : ''}`}
              onClick={() => go(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <item.Icon size={17} strokeWidth={1.6} aria-hidden />
              {item.label}
              {item.id === 'care' && careDueCount > 0 && (
                <span className="nav-count">{careDueCount}</span>
              )}
            </button>
          );
        })}
        <button
          className={`nav-btn${page === 'settings' ? ' active' : ''}`}
          onClick={() => go('settings')}
          aria-current={page === 'settings' ? 'page' : undefined}
          style={{ marginTop: 'auto' }}
        >
          <Settings size={17} strokeWidth={1.6} aria-hidden />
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
              onClick={() => go(item.id)}
              aria-current={active ? 'page' : undefined}
            >
              <span className="nav-icon-wrap">
                <item.Icon size={19} strokeWidth={1.6} aria-hidden />
                {item.id === 'care' && careDueCount > 0 && (
                  <span className="nav-count mobile">{careDueCount}</span>
                )}
              </span>
              {item.label}
            </button>
          );
        })}
        <button
          className={`nav-btn${moreOpen ? ' active' : ''}${morePath && !moreOpen ? ' on-path' : ''}`}
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          aria-label={moreCurrent ? `More · ${moreCurrent.label}` : 'More'}
        >
          <span className="nav-icon-wrap">
            {moreCurrent && !moreOpen ? (
              <moreCurrent.Icon size={19} strokeWidth={1.6} aria-hidden />
            ) : (
              <MoreHorizontal size={19} strokeWidth={1.6} aria-hidden />
            )}
          </span>
          {moreCurrent && !moreOpen ? moreCurrent.label.split(' ')[0] : 'More'}
        </button>
      </nav>

      {moreOpen && (
        <div
          className="confirm-sheet"
          role="dialog"
          aria-modal="true"
          aria-labelledby="more-sheet-title"
        >
          <div className="confirm-card more-card">
            <div className="confirm-card-head">
              <h2 id="more-sheet-title">Also on your desk</h2>
              <button
                type="button"
                className="icon-close"
                aria-label="Close"
                onClick={() => setMoreOpen(false)}
              >
                <X size={18} strokeWidth={1.6} />
              </button>
            </div>
            <div className="more-list">
              {MORE_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`more-row${page === item.id ? ' current' : ''}`}
                  onClick={() => go(item.id)}
                  aria-current={page === item.id ? 'page' : undefined}
                >
                  <span className="action-icon">
                    <item.Icon size={18} strokeWidth={1.6} aria-hidden />
                  </span>
                  <span>
                    <strong>{item.label}</strong>
                    <span className="row-sub">{item.hint}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
