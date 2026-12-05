import { useState, type FormEvent } from 'react';
import type { StoreApi } from '../hooks/useStore';

type Props = { store: StoreApi };

export function PrayerPage({ store }: Props) {
  const { state, togglePrayer, addPrayer, markReadingDay } = store;
  const [title, setTitle] = useState('');
  const openPrayers = state.prayers.filter((p) => !p.answered);
  const answered = state.prayers.filter((p) => p.answered);
  const nextReading = state.reading.days.find((d) => !d.completed) ?? state.reading.days.at(-1);

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    addPrayer({ title: title.trim(), detail: '' });
    setTitle('');
  }

  return (
    <div className="page">
      <p className="hero-kicker" style={{ color: 'var(--sage)' }}>Prayer & reading</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--forest)', margin: '0 0 16px' }}>
        Habits of attention
      </h1>

      <div className="habit-hero list-enter">
        <div>
          <p className="streak-num">{state.reading.streak}</p>
          <p className="streak-label">day streak · {state.reading.name}</p>
        </div>
        <div style={{ textAlign: 'right' }}>
          <p style={{ margin: 0, fontSize: '0.85rem', opacity: 0.8 }}>Longest</p>
          <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-display)', fontSize: '1.8rem' }}>
            {state.reading.longestStreak}
          </p>
        </div>
      </div>

      <section className="section" style={{ marginTop: 22 }}>
        <div className="section-head">
          <h2>Today’s reading</h2>
          <span>Day {nextReading?.day}</span>
        </div>
        {nextReading && (
          <button
            className={`reading-day${nextReading.completed ? ' done' : ''}`}
            onClick={() => markReadingDay(nextReading.day)}
          >
            <span className="check">{nextReading.completed ? '✓' : ''}</span>
            <span>
              <p className="row-title">{nextReading.passage}</p>
              <p className="row-sub">{nextReading.completed ? 'Completed' : 'Tap to mark complete'}</p>
            </span>
            <span className="badge">read</span>
          </button>
        )}

        <div className="reading-track list-enter">
          {state.reading.days.slice(0, 8).map((day) => (
            <button
              key={day.day}
              className={`reading-day${day.completed ? ' done' : ''}`}
              onClick={() => markReadingDay(day.day)}
            >
              <span className="check">{day.completed ? '✓' : ''}</span>
              <span>
                <p className="row-title">Day {day.day}</p>
                <p className="row-sub">{day.passage}</p>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2>Prayer list</h2>
          <span>{openPrayers.length} open</span>
        </div>

        <form onSubmit={onAdd} style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Add a prayer…"
            aria-label="New prayer"
            style={{
              flex: 1,
              border: '1px solid var(--line)',
              borderRadius: 12,
              padding: '12px 14px',
              background: 'var(--surface-strong)',
            }}
          />
          <button className="cta" type="submit" style={{ animation: 'none' }}>
            Add
          </button>
        </form>

        <div className="row-list list-enter">
          {openPrayers.map((prayer) => (
            <button key={prayer.id} className="task-row" onClick={() => togglePrayer(prayer.id)}>
              <span className="check" />
              <span>
                <p className="row-title">{prayer.title}</p>
                {prayer.detail && <p className="row-sub">{prayer.detail}</p>}
              </span>
            </button>
          ))}
        </div>

        {answered.length > 0 && (
          <>
            <h3 style={{ marginTop: 22, fontSize: '1rem', color: 'var(--muted)' }}>Answered</h3>
            <div className="row-list">
              {answered.map((prayer) => (
                <button key={prayer.id} className="task-row done" onClick={() => togglePrayer(prayer.id)}>
                  <span className="check">✓</span>
                  <span>
                    <p className="row-title">{prayer.title}</p>
                    {prayer.detail && <p className="row-sub">{prayer.detail}</p>}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
