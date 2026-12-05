import { useMemo, useState } from 'react';
import { format, parseISO } from 'date-fns';
import type { StoreApi } from '../hooks/useStore';
import type { CarePerson } from '../types';

type Props = { store: StoreApi };

export function CarePage({ store }: Props) {
  const { state, updateCare } = store;
  const [activeId, setActiveId] = useState(state.care[0]?.id ?? '');
  const people = useMemo(
    () =>
      [...state.care].sort((a, b) => {
        const priority = { high: 0, medium: 1, low: 2 } as const;
        return priority[a.priority] - priority[b.priority] || a.nextFollowUp.localeCompare(b.nextFollowUp);
      }),
    [state.care],
  );
  const active = people.find((p) => p.id === activeId) ?? people[0];

  if (!active) {
    return (
      <div className="page">
        <h1 className="brand" style={{ fontSize: '2rem', color: 'var(--forest)' }}>Pastoral care</h1>
        <p className="empty">No care notes yet.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <p className="hero-kicker" style={{ color: 'var(--sage)' }}>Pastoral care</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--forest)', margin: '0 0 8px' }}>
        People & follow-ups
      </h1>
      <p className="meta" style={{ marginBottom: 18 }}>
        Gentle reminders for visits, calls, and prayer — not a church database.
      </p>

      <div className="row-list list-enter" style={{ marginBottom: 18 }}>
        {people.map((person) => (
          <button
            key={person.id}
            className="row row-interactive"
            onClick={() => setActiveId(person.id)}
            style={
              person.id === active.id
                ? { borderColor: 'rgba(47, 90, 69, 0.35)' }
                : undefined
            }
          >
            <span className={`badge ${person.priority}`}>{person.kind}</span>
            <span>
              <p className="row-title">{person.name}</p>
              <p className="row-sub">Follow up {format(parseISO(person.nextFollowUp), 'MMM d')}</p>
            </span>
            <span className="meta">{person.priority}</span>
          </button>
        ))}
      </div>

      <article className="panel">
        <div className="section-head">
          <h2 style={{ margin: 0, fontSize: '1.4rem' }}>{active.name}</h2>
          <span className={`badge ${active.priority}`}>{active.kind}</span>
        </div>
        <p style={{ margin: '0 0 12px', lineHeight: 1.5 }}>{active.situation}</p>
        <p className="meta">
          Last contact {format(parseISO(active.lastContact), 'MMM d')} · next{' '}
          {format(parseISO(active.nextFollowUp), 'MMM d')}
        </p>

        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="care-notes">Notes</label>
          <textarea
            id="care-notes"
            value={active.notes}
            onChange={(e) => updateCare(active.id, { notes: e.target.value })}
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

        <button
          className="cta"
          onClick={() =>
            updateCare(active.id, {
              lastContact: '2026-12-05',
              nextFollowUp: '2026-12-12',
            })
          }
        >
          Mark contacted today
        </button>
      </article>
    </div>
  );
}
