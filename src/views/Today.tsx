import { format } from 'date-fns';
import { BookOpen, CheckCircle2, Flame, Heart, Mail, Phone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { PageId } from '../components/AppShell';
import { PersonalRhythm } from '../components/PersonalRhythm';
import type { StoreApi } from '../hooks/useStore';
import { buildMorningDigest, mailtoForDigest } from '../lib/digest';
import { APP_TODAY, formatTime, isAppToday } from '../lib/dates';
import { logMetric } from '../lib/metrics';
import { formatPhoneDisplay, telHref } from '../lib/phone';

type Props = {
  store: StoreApi;
  onNavigate: (page: PageId) => void;
};

export function TodayPage({ store, onNavigate }: Props) {
  const { state } = store;
  const digest = useMemo(() => buildMorningDigest(state), [state]);
  const [digestSaved, setDigestSaved] = useState(false);
  const [emailHint, setEmailHint] = useState<string | null>(null);

  const todayEvents = state.events
    .filter((e) => isAppToday(e.start))
    .sort((a, b) => a.start.localeCompare(b.start));
  const careDue = [...digest.overdueCare, ...digest.dueTodayCare];
  const openTasks = state.tasks.filter((t) => !t.done);
  const digestsOn = state.settings.digestsEnabled !== false;

  useEffect(() => {
    if (!digestsOn) return;
    let cancelled = false;
    void fetch('/api/digest', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'in_app' }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data?.ok) {
          setDigestSaved(true);
          logMetric('digest_saved', digest.date, { channel: 'in_app' });
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [digestsOn, digest.date]);

  async function emailDigest() {
    const preferred =
      state.settings.digestEmail?.trim() ||
      emailHint ||
      undefined;
    try {
      const res = await fetch('/api/digest', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ channel: 'email', markEmailed: true }),
      });
      const data = (await res.json()) as { mailtoHint?: string | null; ok?: boolean };
      if (data.mailtoHint) setEmailHint(data.mailtoHint);
      const to = preferred || data.mailtoHint || '';
      window.location.href = mailtoForDigest(digest, to);
      setDigestSaved(true);
    } catch {
      window.location.href = mailtoForDigest(digest, preferred);
    }
  }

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

      {digestsOn && (
        <section className="section">
          <div className="digest-plane list-enter">
            <div className="digest-head">
              <div>
                <p className="focus-label">Morning brief</p>
                <p className="digest-summary">{digest.summary}</p>
              </div>
              <button
                className="cta secondary digest-mail"
                type="button"
                onClick={() => void emailDigest()}
              >
                <Mail size={15} strokeWidth={1.75} aria-hidden />
                Email draft
              </button>
            </div>

            <p className="digest-focus">
              <span className="digest-focus-label">Today’s focus</span>
              {digest.focus}
            </p>

            {(digest.overdueCare.length > 0 || digest.dueTodayCare.length > 0) && (
              <div className="digest-block">
                <p className="digest-block-title">Care follow-ups</p>
                <ul className="digest-list">
                  {digest.overdueCare.map((person) => (
                    <li key={person.id}>
                      <button
                        type="button"
                        className="digest-link"
                        onClick={() => onNavigate('care')}
                      >
                        <strong>{person.name}</strong>
                        <span>
                          {person.kind}
                          {person.overdueDays > 0
                            ? ` · ${person.overdueDays === 1 ? '1 day overdue' : `${person.overdueDays} days overdue`}`
                            : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                  {digest.dueTodayCare.map((person) => (
                    <li key={person.id}>
                      <button
                        type="button"
                        className="digest-link"
                        onClick={() => onNavigate('care')}
                      >
                        <strong>{person.name}</strong>
                        <span>{person.kind} · due today</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {digest.dueTasks.length > 0 && (
              <div className="digest-block">
                <p className="digest-block-title">Due on the desk</p>
                <ul className="digest-list">
                  {digest.dueTasks.slice(0, 4).map((task) => (
                    <li key={task.id}>
                      <button
                        type="button"
                        className="digest-link"
                        onClick={() => onNavigate('tasks')}
                      >
                        <strong>{task.title}</strong>
                        <span>{task.dueDate === digest.date ? 'due today' : task.dueDate}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {digest.reading && (
              <p className="digest-reading">
                Reading · {digest.reading.passage}
                <span className="tabular"> · {digest.reading.streak} day streak</span>
              </p>
            )}

            <p className="meta digest-foot">
              {digestSaved
                ? 'Brief saved to your desk for today.'
                : `Ready around ${formatHour(state.settings.morningDigestHour)} — stays personal to you.`}
            </p>
          </div>
        </section>
      )}

      <section className="section">
        <PersonalRhythm state={state} compact />
      </section>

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

function formatHour(hour: number | undefined) {
  const h = typeof hour === 'number' && hour >= 0 && hour <= 23 ? hour : 6;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}
