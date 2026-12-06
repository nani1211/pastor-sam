import { format } from 'date-fns';
import { BookOpen, CheckCircle2, Flame, Heart, Mail, Phone, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { PageId } from '../components/AppShell';
import type { StoreApi } from '../hooks/useStore';
import { buildMorningDigest, mailtoForDigest } from '../lib/digest';
import {
  APP_TODAY,
  careKindLabel,
  eventKindLabel,
  formatTime,
  isAppToday,
} from '../lib/dates';
import { logMetric } from '../lib/metrics';
import { formatPhoneDisplay, telHref } from '../lib/phone';

type Props = {
  store: StoreApi;
  onNavigate: (page: PageId) => void;
};

export function TodayPage({ store, onNavigate }: Props) {
  const { state } = store;
  const digest = useMemo(() => buildMorningDigest(state), [state]);
  const [digestStatus, setDigestStatus] = useState<'idle' | 'ready' | 'error'>('idle');
  const [digestError, setDigestError] = useState<string | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [emailConfirmOpen, setEmailConfirmOpen] = useState(false);
  const [emailBanner, setEmailBanner] = useState<string | null>(null);
  const [briefHiddenToday, setBriefHiddenToday] = useState(false);

  const todayEvents = state.events
    .filter((e) => isAppToday(e.start))
    .sort((a, b) => a.start.localeCompare(b.start));
  const visibleEvents = todayEvents.slice(0, 3);
  const moreEvents = Math.max(0, todayEvents.length - visibleEvents.length);
  const careDue = [...digest.overdueCare, ...digest.dueTodayCare];
  const nextPerson = careDue[0] ?? null;
  const openTasks = state.tasks.filter((t) => !t.done);
  const digestsOn = state.settings.digestsEnabled !== false && !briefHiddenToday;
  const activeSermon =
    state.sermons.find((s) => s.status === 'draft' || s.status === 'ready') ??
    state.sermons[0];

  useEffect(() => {
    if (!digestsOn) return;
    let cancelled = false;
    setDigestStatus('idle');
    setDigestError(null);
    void fetch('/api/digest', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'in_app' }),
    })
      .then(async (r) => {
        if (!r.ok) throw new Error('Couldn’t save the morning brief.');
        return r.json();
      })
      .then((data) => {
        if (cancelled) return;
        if (data?.ok) {
          setDigestStatus('ready');
          logMetric('digest_saved', digest.date, { channel: 'in_app' });
        } else {
          setDigestStatus('error');
          setDigestError('Couldn’t save the morning brief. Try again.');
        }
      })
      .catch(() => {
        if (cancelled) return;
        setDigestStatus('error');
        setDigestError('Couldn’t reach your desk. The brief is still here on this phone.');
      });
    return () => {
      cancelled = true;
    };
  }, [digestsOn, digest.date]);

  async function confirmEmailDigest() {
    const preferred =
      state.settings.digestEmail?.trim() || emailHint || undefined;
    setEmailConfirmOpen(false);
    try {
      const res = await fetch('/api/digest', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ channel: 'email', markEmailed: true }),
      });
      if (!res.ok) throw new Error('save_failed');
      const data = (await res.json()) as { mailtoHint?: string | null; ok?: boolean };
      if (data.mailtoHint) setEmailHint(data.mailtoHint);
      const to = preferred || data.mailtoHint || '';
      setDigestStatus('ready');
      setEmailBanner('Draft opened in mail · brief marked for today');
      window.location.href = mailtoForDigest(digest, to);
    } catch {
      setDigestStatus('error');
      setDigestError('Couldn’t prepare the email draft. You can still copy from Settings later.');
    }
  }

  async function retryDigestSave() {
    setDigestError(null);
    setDigestStatus('idle');
    try {
      const res = await fetch('/api/digest', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ channel: 'in_app' }),
      });
      if (!res.ok) throw new Error('fail');
      setDigestStatus('ready');
    } catch {
      setDigestStatus('error');
      setDigestError('Still couldn’t save. You’re fine working offline on this phone.');
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <p className="hero-kicker">{format(APP_TODAY, 'EEEE · MMMM d')}</p>
        <h1 className="brand">Pastor Sam</h1>
        <p className="hero-lede">One clear morning. Who needs you, what’s next, what you’re preaching.</p>
      </header>

      {emailBanner && (
        <p className="banner-note list-enter" role="status">
          {emailBanner}
          <button type="button" className="link-quiet" onClick={() => setEmailBanner(null)}>
            Dismiss
          </button>
        </p>
      )}

      {digestsOn ? (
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
                onClick={() => setEmailConfirmOpen(true)}
              >
                <Mail size={15} strokeWidth={1.75} aria-hidden />
                Email draft
              </button>
            </div>

            <p className="digest-focus">
              <span className="digest-focus-label">Today’s focus</span>
              {digest.focus}
            </p>

            {nextPerson && (
              <div className="next-act">
                <p className="digest-block-title">Start here</p>
                <p className="row-title">{nextPerson.name}</p>
                <p className="row-sub">
                  {careKindLabel(nextPerson.kind)}
                  {nextPerson.overdueDays > 0
                    ? ` · ${nextPerson.overdueDays === 1 ? '1 day overdue' : `${nextPerson.overdueDays} days overdue`}`
                    : ' · due today'}
                  {nextPerson.priority === 'high' ? ' · high priority' : ''}
                </p>
                <p className="row-sub" style={{ marginTop: 6 }}>
                  {nextPerson.situation}
                </p>
                <div className="card-actions" style={{ marginTop: 12, paddingTop: 12 }}>
                  {nextPerson.phone && (
                    <a className="cta" href={telHref(nextPerson.phone)}>
                      <Phone size={15} strokeWidth={1.75} aria-hidden />
                      Call {formatPhoneDisplay(nextPerson.phone)}
                    </a>
                  )}
                  <button className="cta secondary" type="button" onClick={() => onNavigate('care')}>
                    Open care notes
                  </button>
                </div>
              </div>
            )}

            {careDue.length > 1 && (
              <div className="digest-block">
                <p className="digest-block-title">Also waiting</p>
                <ul className="digest-list">
                  {careDue.slice(1, 3).map((person) => (
                    <li key={person.id}>
                      <button
                        type="button"
                        className="digest-link"
                        onClick={() => onNavigate('care')}
                      >
                        <strong>{person.name}</strong>
                        <span>
                          {careKindLabel(person.kind)}
                          {person.priority === 'high' ? ' · high priority' : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {careDue.length > 3 && (
                  <button className="link-quiet" type="button" onClick={() => onNavigate('care')}>
                    All care ({careDue.length})
                  </button>
                )}
              </div>
            )}

            {careDue.length === 0 && (
              <p className="empty" style={{ marginTop: 8 }}>
                Nobody’s waiting on a follow-up today.{' '}
                <button className="link-quiet" type="button" onClick={() => onNavigate('care')}>
                  Open care
                </button>
              </p>
            )}

            {digest.dueTasks.length > 0 && (
              <div className="digest-block">
                <p className="digest-block-title">Due on the desk</p>
                <ul className="digest-list">
                  {digest.dueTasks.slice(0, 3).map((task) => (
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

            {digestError && (
              <p className="error-note" role="alert">
                {digestError}{' '}
                <button className="link-quiet" type="button" onClick={() => void retryDigestSave()}>
                  Retry
                </button>
              </p>
            )}

            <div className="digest-foot-row">
              <p className="meta digest-foot">
                {digestStatus === 'ready'
                  ? 'On your desk for today.'
                  : `Ready around ${formatHour(state.settings.morningDigestHour)} — stays personal to you.`}
              </p>
              <button
                className="link-quiet"
                type="button"
                onClick={() => setBriefHiddenToday(true)}
              >
                Hide brief today
              </button>
            </div>
          </div>
        </section>
      ) : (
        state.settings.digestsEnabled !== false && (
          <p className="meta" style={{ marginBottom: 16 }}>
            Morning brief hidden for today.{' '}
            <button className="link-quiet" type="button" onClick={() => setBriefHiddenToday(false)}>
              Show it
            </button>
          </p>
        )
      )}

      <section className="section">
        <div className="section-head">
          <h2>Coming up</h2>
          <button className="link-quiet" onClick={() => onNavigate('calendar')}>
            Whole week
          </button>
        </div>
        <div className="row-list list-enter">
          {todayEvents.length === 0 && <p className="empty">Calendar’s clear for today.</p>}
          {visibleEvents.map((event) => (
            <button
              key={event.id}
              className="row row-interactive"
              onClick={() => onNavigate('calendar')}
            >
              <span className="time-chip">{formatTime(event.start)}</span>
              <span>
                <p className="row-title">{event.title}</p>
                <p className="row-sub">{event.location || eventKindLabel(event.kind)}</p>
              </span>
              <span className={`badge ${event.kind}`}>{eventKindLabel(event.kind)}</span>
            </button>
          ))}
          {moreEvents > 0 && (
            <button className="link-quiet" type="button" onClick={() => onNavigate('calendar')}>
              {moreEvents === 1 ? '1 more today' : `${moreEvents} more today`}
            </button>
          )}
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
            <span>{activeSermon?.title ?? 'Open sermon prep'}</span>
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
            <span className="tabular">
              {openTasks.length === 1 ? '1 still open' : `${openTasks.length} still open`}
            </span>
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

      {emailConfirmOpen && (
        <div className="confirm-sheet" role="dialog" aria-modal="true" aria-labelledby="email-confirm-title">
          <div className="confirm-card">
            <div className="confirm-card-head">
              <h2 id="email-confirm-title">Email this brief?</h2>
              <button
                type="button"
                className="icon-close"
                aria-label="Cancel"
                onClick={() => setEmailConfirmOpen(false)}
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>
            <p className="field-help">
              Opens your mail app with today’s care and focus filled in. Nothing is sent until you hit send there.
            </p>
            <div className="card-actions">
              <button className="cta" type="button" onClick={() => void confirmEmailDigest()}>
                Open mail draft
              </button>
              <button
                className="cta secondary"
                type="button"
                onClick={() => setEmailConfirmOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function formatHour(hour: number | undefined) {
  const h = typeof hour === 'number' && hour >= 0 && hour <= 23 ? hour : 6;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const twelve = h % 12 === 0 ? 12 : h % 12;
  return `${twelve} ${suffix}`;
}
