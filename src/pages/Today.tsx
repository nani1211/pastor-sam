import { format } from 'date-fns';
import type { PageId } from '../components/AppShell';
import type { StoreApi } from '../hooks/useStore';
import { APP_TODAY, formatTime, isAppToday } from '../lib/dates';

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
        <p className="hero-lede">
          Your quiet desk for today’s focus, the people in your care, and the word you’re preparing.
        </p>
      </header>

      <div className="status-strip list-enter">
        <span className="status-pill tabular">
          {careDue.length} awaiting follow-up
        </span>
        <span className="status-pill meta tabular">{openTasks.length} open tasks</span>
        <span className="status-pill calm tabular">{state.reading.streak}-day streak</span>
      </div>

      <section className="section">
        <div className="focus-plane">
          <p className="focus-label">Today’s focus</p>
          <p className="focus-text">{state.settings.weeklyFocus}</p>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Next up</h2>
          <button className="link-quiet" onClick={() => onNavigate('calendar')}>
            See the week
          </button>
        </div>
        <div className="row-list list-enter">
          {todayEvents.length === 0 && (
            <p className="empty">Nothing on the calendar for today.</p>
          )}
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
          <h2>People to check on</h2>
          <button className="link-quiet" onClick={() => onNavigate('care')}>
            All care notes
          </button>
        </div>
        <div className="row-list list-enter">
          {careDue.map((person) => (
            <button
              key={person.id}
              className="row row-interactive"
              onClick={() => onNavigate('care')}
            >
              <span className={`badge ${person.priority === 'high' ? 'high' : person.kind}`}>
                {person.kind}
              </span>
              <span>
                <p className="row-title">{person.name}</p>
                <p className="row-sub">{person.situation}</p>
                <p className="row-body">{person.notes}</p>
              </span>
              <span className="meta">Due today</span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Quick actions</h2>
        </div>
        <div className="quick-actions list-enter">
          <button className="action" onClick={() => onNavigate('sermons')}>
            <strong>Continue sermon</strong>
            <span>Hope That Holds</span>
          </button>
          <button className="action" onClick={() => onNavigate('prayer')}>
            <strong>Prayer & reading</strong>
            <span className="tabular">{state.reading.streak}-day streak</span>
          </button>
          <button className="action" onClick={() => onNavigate('tasks')}>
            <strong>Ministry tasks</strong>
            <span className="tabular">{openTasks.length} still open</span>
          </button>
          <button className="action" onClick={() => onNavigate('care')}>
            <strong>Log a follow-up</strong>
            <span>Visit, call, or prayer</span>
          </button>
        </div>
      </section>

      <p className="sample-note">Sample week of Dec 5, 2026 · saved only on this device.</p>
    </div>
  );
}
