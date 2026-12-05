import { format, parseISO } from 'date-fns';
import { useMemo, useState } from 'react';
import type { StoreApi } from '../hooks/useStore';
import type { Sermon } from '../types';

const STATUS_ORDER: Sermon['status'][] = ['draft', 'outline', 'idea', 'ready', 'preached'];

type Props = { store: StoreApi };

export function SermonsPage({ store }: Props) {
  const { state, updateSermon } = store;
  const [activeId, setActiveId] = useState(state.sermons[0]?.id ?? '');
  const active = useMemo(
    () => state.sermons.find((s) => s.id === activeId) ?? state.sermons[0],
    [state.sermons, activeId],
  );

  if (!active) {
    return (
      <div className="page">
        <p className="eyebrow">Sermon prep</p>
        <h1 className="brand" style={{ fontSize: '2rem', color: 'var(--ink)' }}>
          Outline & draft
        </h1>
        <p className="empty">No sermons yet.</p>
      </div>
    );
  }

  return (
    <div className="page">
      <p className="eyebrow">Sermon prep</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 8px' }}>
        Outline & draft
      </h1>
      <p className="meta" style={{ marginBottom: 18 }}>
        Scripture, outline, and draft sections for the message you’re shaping.
      </p>

      <div className="row-list list-enter" style={{ marginBottom: 20 }}>
        {[...state.sermons]
          .sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status))
          .map((sermon) => (
            <button
              key={sermon.id}
              className="row row-interactive"
              onClick={() => setActiveId(sermon.id)}
              style={
                sermon.id === active.id
                  ? { borderColor: '#d9d2c6', boxShadow: 'var(--shadow-lift)' }
                  : undefined
              }
            >
              <span className={`badge ${sermon.status}`}>{sermon.status}</span>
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
            <h3 style={{ marginTop: 18, marginBottom: 0, fontSize: '1.05rem' }}>Draft sections</h3>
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
            Still in outline — draft sections appear once writing begins.
          </p>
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
            {active.status === 'draft' ? 'Mark ready' : 'Continue drafting'}
          </button>
        </div>
      </article>
    </div>
  );
}
