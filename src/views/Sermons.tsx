import { format, parseISO } from 'date-fns';
import { useMemo, useState } from 'react';
import type { StoreApi } from '../hooks/useStore';
import type { Sermon } from '../types';

const STATUS_ORDER: Sermon['status'][] = ['draft', 'outline', 'idea', 'ready', 'preached'];

type Props = { store: StoreApi };

export function SermonsPage({ store }: Props) {
  const { state, updateSermon } = store;
  const [activeId, setActiveId] = useState(state.sermons[0]?.id ?? '');
  const [assistBusy, setAssistBusy] = useState(false);
  const [assistNote, setAssistNote] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const active = useMemo(
    () => state.sermons.find((s) => s.id === activeId) ?? state.sermons[0],
    [state.sermons, activeId],
  );

  async function suggestOutline() {
    if (!active || assistBusy) return;
    setAssistBusy(true);
    setAssistNote(null);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: 'sermon_outline', sermonId: active.id }),
      });
      const data = (await res.json()) as {
        suggestions?: string[];
        note?: string;
        source?: string;
      };
      if (!res.ok) {
        setAssistNote('Couldn’t get suggestions right now.');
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

  function keepSuggestion(line: string) {
    if (!active) return;
    if (active.outline.some((o) => o.trim().toLowerCase() === line.trim().toLowerCase())) {
      return;
    }
    updateSermon(active.id, {
      outline: [...active.outline, line],
      status: active.status === 'idea' ? 'outline' : active.status,
    });
  }

  if (!active) {
    return (
      <div className="page">
        <p className="eyebrow">Sunday</p>
        <h1 className="brand" style={{ fontSize: '2rem', color: 'var(--ink)' }}>
          The message
        </h1>
        <p className="empty">Nothing cooking yet.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <p className="eyebrow">Sunday</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 8px' }}>
        The message
      </h1>
      <p className="meta" style={{ marginBottom: 18 }}>
        Texts, outline, and the parts you’ve already written.
      </p>

      <div className="row-list list-enter" style={{ marginBottom: 20 }}>
        {[...state.sermons]
          .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
          .map((sermon) => (
            <button
              key={sermon.id}
              className="row row-interactive"
              onClick={() => {
                setActiveId(sermon.id);
                setSuggestions([]);
                setAssistNote(null);
              }}
              style={
                sermon.id === active.id
                  ? { borderColor: '#d9d2c6', boxShadow: 'var(--shadow-lift)' }
                  : undefined
              }
            >
              <span className={`badge ${sermon.status}`}>
                {sermon.status === 'ready'
                  ? 'Ready'
                  : sermon.status === 'draft'
                    ? 'Draft'
                    : sermon.status === 'outline'
                      ? 'Outline'
                      : sermon.status === 'idea'
                        ? 'Idea'
                        : 'Preached'}
              </span>
              <span>
                <p className="row-title">{sermon.title}</p>
                <p className="row-sub">{sermon.series}</p>
              </span>
              <span className="meta tabular">{format(parseISO(sermon.updatedAt), 'MMM d')}</span>
            </button>
          ))}
      </div>

      <article className="panel list-enter">
        <div className="section-head" style={{ marginBottom: 4 }}>
          <h2 style={{ margin: 0, fontSize: '1.45rem' }}>{active.title}</h2>
          <select
            aria-label="Sermon status"
            value={active.status}
            onChange={(e) =>
              updateSermon(active.id, { status: e.target.value as Sermon['status'] })
            }
            style={{
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '8px 10px',
              background: 'var(--card)',
            }}
          >
            {STATUS_ORDER.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        <p className="meta">{active.series}</p>
        <div className="scripture">
          {active.scripture.map((ref) => (
            <span key={ref}>{ref}</span>
          ))}
        </div>

        <h3 style={{ marginTop: 18, marginBottom: 0, fontSize: '1.05rem' }}>Outline</h3>
        <ol className="outline-list">
          {active.outline.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>

        {active.draftSections.length > 0 && (
          <>
            <h3 style={{ marginTop: 18, marginBottom: 0, fontSize: '1.05rem' }}>Draft so far</h3>
            {active.draftSections.map((section) => (
              <div className="draft-block" key={section.heading}>
                <strong>{section.heading}</strong>
                <p>{section.body}</p>
              </div>
            ))}
          </>
        )}

        {active.draftSections.length === 0 && (
          <p className="empty" style={{ marginTop: 16 }}>
            Still collecting the bones. Writing comes next.
          </p>
        )}

        {state.settings.aiHelpersEnabled !== false && (
          <div className="assist-block">
            <button
              className="cta secondary"
              type="button"
              disabled={assistBusy}
              onClick={() => void suggestOutline()}
            >
              {assistBusy ? 'Thinking…' : 'Suggest outline points'}
            </button>
            <p className="field-help" style={{ marginTop: 8 }}>
              Optional helper for your desk — never auto-writes the sermon.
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
                      onClick={() => keepSuggestion(line)}
                    >
                      Keep
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="card-actions">
          <button
            className="cta"
            onClick={() =>
              updateSermon(active.id, {
                status: active.status === 'draft' ? 'ready' : 'draft',
              })
            }
          >
            {active.status === 'draft' ? 'Ready for Sunday' : 'Keep drafting'}
          </button>
        </div>
      </article>
    </div>
  );
}
