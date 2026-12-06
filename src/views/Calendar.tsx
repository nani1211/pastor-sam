import { format, isSameDay, parseISO } from 'date-fns';
import { useMemo, useState } from 'react';
import type { StoreApi } from '../hooks/useStore';
import { APP_TODAY, eventKindLabel, formatTimeRange, weekDays } from '../lib/dates';

type Props = { store: StoreApi };

export function CalendarPage({ store }: Props) {
  const { state } = store;
  const days = weekDays(APP_TODAY);
  const [selected, setSelected] = useState(APP_TODAY);

  const events = useMemo(
    () =>
      state.events
        .filter((event) => isSameDay(parseISO(event.start), selected))
        .sort((a, b) => a.start.localeCompare(b.start)),
    [state.events, selected],
  );

  return (
    <div className="page">
      <p className="eyebrow">Week</p>
      <h1 className="brand" style={{ fontSize: '2.2rem', color: 'var(--ink)', margin: '0 0 8px' }}>
        What’s on
      </h1>
      <p className="meta" style={{ marginBottom: 18 }}>
        Services, meetings, study time, visits.
      </p>

      <div className="week-strip list-enter">
        {days.map((day) => {
          const active = isSameDay(day, selected);
          const hasEvents = state.events.some((event) =>
            isSameDay(parseISO(event.start), day),
          );
          return (
            <button
              key={day.toISOString()}
              className={`week-day${active ? ' active' : ''}`}
              onClick={() => setSelected(day)}
              aria-pressed={active}
              data-has-events={hasEvents ? 'true' : undefined}
            >
              <span className="dow">{format(day, 'EEE')}</span>
              <span className="dom">{format(day, 'd')}</span>
            </button>
          );
        })}
      </div>

      <div className="section-head">
        <h2>{format(selected, 'EEEE, MMM d')}</h2>
        <span className="tabular">
          {events.length === 0 ? 'Free' : `${events.length} things`}
        </span>
      </div>

      <div className="row-list list-enter">
        {events.length === 0 && <p className="empty">Nothing planned this day.</p>}
        {events.map((event) => (
          <div key={event.id} className="panel">
            <div className="section-head" style={{ marginBottom: 6 }}>
              <h3 style={{ margin: 0 }}>{event.title}</h3>
              <span className={`badge ${event.kind}`}>{eventKindLabel(event.kind)}</span>
            </div>
            <p className="row-sub tabular" style={{ margin: 0 }}>
              {formatTimeRange(event.start, event.end)}
              {event.location ? ` · ${event.location}` : ''}
            </p>
            {event.notes && (
              <p style={{ margin: '12px 0 0', lineHeight: 1.5, fontSize: 15 }}>{event.notes}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
