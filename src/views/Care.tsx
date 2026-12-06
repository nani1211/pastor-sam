import { Phone } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { StoreApi } from '../hooks/useStore';
import { addDays, parseISO, format } from 'date-fns';
import { appDayIso, careKindLabel, formatHumanDate } from '../lib/dates';
import { formatPhoneDisplay, telHref } from '../lib/phone';
import type { CarePerson } from '../types';

function shiftDays(isoDay: string, days: number) {
  return format(addDays(parseISO(isoDay), days), 'yyyy-MM-dd');
}

type Props = { store: StoreApi };

export function CarePage({ store }: Props) {
  const { state, updateCare } = store;
  const [activeId, setActiveId] = useState(state.care[0]?.id ?? '');
  const [closeNote, setCloseNote] = useState('');
  const [assistBusy, setAssistBusy] = useState(false);
  const [assistNote, setAssistNote] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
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
  const dueCount = people.filter((p) => p.nextFollowUp <= appDayIso()).length;

  if (!active) {
    return (
      <div className="page">
        <p className="eyebrow">People</p>
        <h1 className="brand" style={{ fontSize: '2rem', color: 'var(--ink)' }}>
          Who you’re walking with
        </h1>
        <p className="empty">Nobody on the list yet.</p>
      </div>
    );
  }

  const canClose = closeNote.trim().length > 0;

  async function summarizeCare() {
    if (!active || assistBusy) return;
    setAssistBusy(true);
    setAssistNote(null);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'care_summary', careId: active.id }),
      });
      const data = (await res.json()) as {
        suggestions?: string[];
        note?: string;
        source?: string;
      };
      if (!res.ok) {
        setAssistNote('Couldn’t summarize right now.');
        return;
      }
      setSuggestions(data.suggestions ?? []);
      setAssistNote(
        `${data.note ?? 'Optional helper.'}${data.source === 'model' ? ' · model' : ' · local'}`,
      );
    } catch {
      setAssistNote('Couldn’t reach the helper.');
    } finally {
      setAssistBusy(false);
    }
  }

  function appendSuggestion(line: string) {
    if (!active) return;
    const next = active.notes?.trim()
      ? `${active.notes.trim()}\n${line}`
      : line;
    updateCare(active.id, { notes: next });
  }

  return (
    <div className="page">
      <p className="eyebrow">People</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 8px' }}>
        Who you’re walking with
      </h1>
      <p className="meta" style={{ marginBottom: 14 }}>
        Just your list — who to call, visit, or hold in prayer.
      </p>

      <p className="meta tabular" style={{ marginBottom: 14 }}>
        {dueCount === 1 ? '1 due today' : `${dueCount} due today`}
        {' · '}
        {people.length} on your list
      </p>

      <div className="row-list list-enter" style={{ marginBottom: 18 }}>
        {people.map((person) => (
          <button
            key={person.id}
            className="row row-interactive"
            onClick={() => {
              setActiveId(person.id);
              setCloseNote('');
              setSuggestions([]);
              setAssistNote(null);
            }}
            style={
              person.id === active.id
                ? { borderColor: '#d9d2c6', boxShadow: 'var(--shadow-lift)' }
                : undefined
            }
          >
            <span className={`badge ${person.priority === 'high' ? 'high' : person.kind}`}>
              {careKindLabel(person.kind)}
              {person.priority === 'high' ? ' · High' : ''}
            </span>
            <span>
              <p className="row-title">{person.name}</p>
              <p className="row-sub">
                Next: {formatHumanDate(person.nextFollowUp)}
                {person.priority === 'high' ? ' · Don’t put this off' : ''}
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
            {careKindLabel(active.kind)}
            {active.priority === 'high' ? ' · High' : ''}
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
          Last talked {formatHumanDate(active.lastContact)} · next{' '}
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
          <label htmlFor="care-notes">What you remember</label>
          <textarea
            id="care-notes"
            value={active.notes}
            onChange={(e) => updateCare(active.id, { notes: e.target.value })}
            placeholder="Something they said… a meal to bring… a verse that helped…"
          />
        </div>

        <div className="field">
          <label htmlFor="care-kind">Kind of follow-up</label>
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

        {state.settings.aiHelpersEnabled !== false && (
          <div className="assist-block">
            <button
              className="cta secondary"
              type="button"
              disabled={assistBusy}
              onClick={() => void summarizeCare()}
            >
              {assistBusy ? 'Summarizing…' : 'Summarize for next visit'}
            </button>
            <p className="field-help" style={{ marginTop: 8 }}>
              Optional helper — private to your desk, not a church report.
            </p>
            {assistNote && <p className="meta">{assistNote}</p>}
            {suggestions.length > 0 && (
              <ul className="assist-list">
                {suggestions.map((line) => (
                  <li key={line}>
                    <span>{line}</span>
                    <button
                      type="button"
                      className="link-quiet"
                      onClick={() => appendSuggestion(line)}
                    >
                      Add to notes
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <p className="field-help" style={{ marginBottom: 8 }}>
          Jot a line before you close this one out
        </p>
        <div className="field">
          <input
            aria-label="Note to close"
            value={closeNote}
            onChange={(e) => setCloseNote(e.target.value)}
            placeholder="Left a voicemail. Checking again Friday."
          />
        </div>

        <div className="card-actions">
          {active.phone && (
            <a className="cta" href={telHref(active.phone)}>
              Call
            </a>
          )}
          <button
            className="cta secondary"
            onClick={() => {
              const today = appDayIso();
              updateCare(active.id, {
                lastContact: today,
                nextFollowUp: shiftDays(today, 7),
              });
            }}
          >
            I reached out
          </button>
          <button
            className={`cta secondary${canClose ? '' : ' is-disabled'}`}
            disabled={!canClose}
            onClick={() => {
              if (!canClose) return;
              const today = appDayIso();
              updateCare(active.id, {
                notes: `${active.notes}${active.notes ? '\n' : ''}${closeNote.trim()}`,
                lastContact: today,
                nextFollowUp: shiftDays(today, 14),
              });
              setCloseNote('');
            }}
          >
            Done for now
          </button>
        </div>
      </article>
    </div>
  );
}
