import { format } from 'date-fns';
import { BookOpen, CheckCircle2, Flame, Heart, Phone } from 'lucide-react';
import type { PageId } from '../components/AppShell';
import type { StoreApi } from '../hooks/useStore';
import { APP_TODAY, formatTime, isAppToday } from '../lib/dates';
import { formatPhoneDisplay, telHref } from '../lib/phone';

type Props = {
  store: StoreApi;
  onNavigate: (page: PageId) => void;
};

export function TodayPage({ store, onNavigate }: Props) {
  const { state } = store;
  const todayEvents = state.events
    .filter((e) => isAppToday(e.start))
    .sort((a, b) => a.start.localeCompare(b.start));
  const careDue = state.care
    .filter((c) => c.nextFollowUp <= '2026-12-05')
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  const openTasks = state.tasks.filter((t) => !t.done);

  return (
    <div className="page">
      <header className="hero">
        <p className="hero-kicker">{format(APP_TODAY, 'EEEE · MMMM d')}</p>
        <h1 className="brand">Pastor Sam</h1>
        <p className="hero-lede">One clear morning. Who needs you, what’s next, what you’re preaching.</p>
      </header>

      <div className="status-strip list-enter">
        <span className="status-pill tabular">
          {careDue.length === 1 ? '1 person waiting' : `${careDue.length} people waiting`}
        </span>
        <span className="status-pill meta tabular">
          {openTasks.length === 1 ? '1 task left' : `${openTasks.length} tasks left`}
        </span>
        <span className="status-pill calm tabular">{state.reading.streak} days reading</span>
      </div>

      <section className="section">
        <div className="focus-plane">
          <p className="focus-label">What matters today</p>
          <p className="focus-text">{state.settings.weeklyFocus}</p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Coming up</h2>
          <button className="link-quiet" onClick={() => onNavigate('calendar')}>
            Whole week
          </button>
        </div>
        <div className="row-list list-enter">
          {todayEvents.length === 0 && <p className="empty">Calendar’s clear for today.</p>}
          {todayEvents.map((event) => (
            <button
              key={event.id}
              className="row row-interactive"
              onClick={() => onNavigate('calendar')}
            >
              <span className="time-chip">{formatTime(event.start)}</span>
              <span>
                <p className="row-title">{event.title}</p>
                <p className="row-sub">{event.location || event.kind}</p>
              </span>
              <span className={`badge ${event.kind}`}>{event.kind}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Need a call or visit</h2>
          <button className="link-quiet" onClick={() => onNavigate('care')}>
            Everyone
          </button>
        </div>
        <div className="row-list list-enter">
          {careDue.map((person) => (
            <div key={person.id} className="row" style={{ gridTemplateColumns: 'auto 1fr' }}>
              <span className={`badge ${person.priority === 'high' ? 'high' : person.kind}`}>
                {person.kind}
              </span>
              <span>
                <p className="row-title">{person.name}</p>
                <p className="row-sub">{person.situation}</p>
                {person.phone && (
                  <p className="row-sub" style={{ marginTop: 8 }}>
                    <a
                      className="phone-link tabular"
                      href={telHref(person.phone)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Phone size={14} strokeWidth={1.75} aria-hidden />
                      {formatPhoneDisplay(person.phone)}
                    </a>
                    <button
                      className="link-quiet"
                      style={{ marginLeft: 12 }}
                      onClick={() => onNavigate('care')}
                    >
                      Notes
                    </button>
                  </p>
                )}
                <p className="row-body">{person.notes}</p>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Jump in</h2>
        </div>
        <div className="quick-actions list-enter">
          <button className="action" onClick={() => onNavigate('sermons')}>
            <span className="action-icon">
              <BookOpen size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <strong>Back to the sermon</strong>
            <span>Hope That Holds</span>
          </button>
          <button className="action" onClick={() => onNavigate('prayer')}>
            <span className="action-icon">
              <Flame size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <strong>Read & pray</strong>
            <span className="tabular">{state.reading.streak} days in a row</span>
          </button>
          <button className="action" onClick={() => onNavigate('tasks')}>
            <span className="action-icon">
              <CheckCircle2 size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <strong>Finish a few things</strong>
            <span className="tabular">{openTasks.length} still open</span>
          </button>
          <button className="action" onClick={() => onNavigate('care')}>
            <span className="action-icon">
              <Heart size={18} strokeWidth={1.75} aria-hidden />
            </span>
            <strong>Write a care note</strong>
            <span>After a call or visit</span>
          </button>
        </div>
      </section>

      <p className="sample-note">Demo week · Dec 5, 2026 · stays on this phone/browser.</p>
    </div>
  );
}
