import { Phone } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { StoreApi } from '../hooks/useStore';
import { formatHumanDate } from '../lib/dates';
import { formatPhoneDisplay, telHref } from '../lib/phone';
import type { CarePerson } from '../types';

type Props = { store: StoreApi };

export function CarePage({ store }: Props) {
  const { state, updateCare } = store;
  const [activeId, setActiveId] = useState(state.care[0]?.id ?? '');
  const [closeNote, setCloseNote] = useState('');
  const people = useMemo(
    () =>
      [...state.care].sort((a, b) => {
        const priority = { high: 0, medium: 1, low: 2 } as const;
        return (
          priority[a.priority] - priority[b.priority] ||
          a.nextFollowUp.localeCompare(b.nextFollowUp)
        );
      }),
    [state.care],
  );
  const active = people.find((p) => p.id === activeId) ?? people[0];
  const dueCount = people.filter((p) => p.nextFollowUp <= '2026-12-05').length;

  if (!active) {
    return (
      <div className="page">
        <p className="eyebrow">Pastoral care</p>
        <h1 className="brand" style={{ fontSize: '2rem', color: 'var(--ink)' }}>
          People & follow-ups
        </h1>
        <p className="empty">No care notes yet.</p>
      </div>
    );
  }

  const canClose = closeNote.trim().length > 0;

  return (
    <div className="page">
      <p className="eyebrow">Pastoral care</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 8px' }}>
        People & follow-ups
      </h1>
      <p className="meta" style={{ marginBottom: 14 }}>
        Gentle reminders for visits, calls, and prayer — your personal list, not a church database.
      </p>

      <div className="status-strip">
        <span className="status-pill tabular">{dueCount} awaiting follow-up</span>
        <span className="status-pill meta tabular">{people.length} in care</span>
      </div>

      <div className="row-list list-enter" style={{ marginBottom: 18 }}>
        {people.map((person) => (
          <button
            key={person.id}
            className="row row-interactive"
            onClick={() => {
              setActiveId(person.id);
              setCloseNote('');
            }}
            style={
              person.id === active.id
                ? { borderColor: '#d9d2c6', boxShadow: 'var(--shadow-lift)' }
                : undefined
            }
          >
            <span className={`badge ${person.priority === 'high' ? 'high' : person.kind}`}>
              {person.kind}
            </span>
            <span>
              <p className="row-title">{person.name}</p>
              <p className="row-sub">
                Follow up {formatHumanDate(person.nextFollowUp)}
                {person.priority === 'high' ? ' · Needs attention' : ''}
              </p>
              {person.phone && (
                <p className="row-sub tabular">{formatPhoneDisplay(person.phone)}</p>
              )}
            </span>
            <span className="meta">{person.priority}</span>
          </button>
        ))}
      </div>

      <article className="panel">
        <div className="section-head">
          <h2 style={{ margin: 0, fontSize: '1.4rem' }}>{active.name}</h2>
          <span className={`badge ${active.priority === 'high' ? 'high' : active.kind}`}>
            {active.kind}
          </span>
        </div>
        <p style={{ margin: '0 0 10px', lineHeight: 1.5, fontSize: 15 }}>{active.situation}</p>
        {active.phone && (
          <p className="row-sub" style={{ margin: '0 0 8px' }}>
            <a className="phone-link tabular" href={telHref(active.phone)}>
              <Phone size={14} strokeWidth={1.75} aria-hidden />
              {formatPhoneDisplay(active.phone)}
            </a>
          </p>
        )}
        <p className="meta">
          Last contact {formatHumanDate(active.lastContact)} · next{' '}
          {formatHumanDate(active.nextFollowUp)}
        </p>

        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="care-phone">Phone</label>
          <input
            id="care-phone"
            className="tabular"
            value={active.phone ?? ''}
            onChange={(e) => updateCare(active.id, { phone: e.target.value })}
            placeholder="312-555-0100"
          />
        </div>

        <div className="field">
          <label htmlFor="care-notes">Care notes</label>
          <textarea
            id="care-notes"
            value={active.notes}
            onChange={(e) => updateCare(active.id, { notes: e.target.value })}
            placeholder="e.g., Left a voicemail, visiting Tuesday afternoon…"
          />
        </div>

        <div className="field">
          <label htmlFor="care-kind">Follow-up type</label>
          <select
            id="care-kind"
            value={active.kind}
            onChange={(e) => updateCare(active.id, { kind: e.target.value as CarePerson['kind'] })}
          >
            <option value="call">Call</option>
            <option value="visit">Visit</option>
            <option value="prayer">Prayer</option>
            <option value="note">Note</option>
          </select>
        </div>

        <p className="field-help" style={{ marginBottom: 8 }}>
          Add a quick note to close this follow-up
        </p>
        <div className="field">
          <input
            aria-label="Note required to close"
            value={closeNote}
            onChange={(e) => setCloseNote(e.target.value)}
            placeholder="e.g., Left voicemail, booked for Friday at 3 PM…"
          />
        </div>

        <div className="card-actions">
          {active.phone && (
            <a className="cta" href={telHref(active.phone)}>
              Call now
            </a>
          )}
          <button
            className="cta secondary"
            onClick={() =>
              updateCare(active.id, {
                lastContact: '2026-12-05',
                nextFollowUp: '2026-12-12',
              })
            }
          >
            Mark contacted
          </button>
          <button
            className={`cta secondary${canClose ? '' : ' is-disabled'}`}
            disabled={!canClose}
            onClick={() => {
              if (!canClose) return;
              updateCare(active.id, {
                notes: `${active.notes}${active.notes ? '\n' : ''}${closeNote.trim()}`,
                lastContact: '2026-12-05',
                nextFollowUp: '2026-12-19',
              });
              setCloseNote('');
            }}
          >
            Close request
          </button>
        </div>
      </article>
    </div>
  );
}
