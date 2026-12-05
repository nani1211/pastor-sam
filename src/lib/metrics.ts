import { format, parseISO, subDays } from 'date-fns';
import { APP_TODAY, appDayIso } from './dates';
import type { AppState } from '../types';

export type MetricEventType =
  | 'care_followup'
  | 'reading_day'
  | 'prayer_answered'
  | 'prayer_opened'
  | 'sermon_edit'
  | 'task_done'
  | 'task_reopened'
  | 'digest_saved';

export type MetricEvent = {
  id?: number | string;
  eventType: MetricEventType | string;
  refId?: string | null;
  meta?: Record<string, unknown>;
  createdAt: string;
};

export type PersonalInsights = {
  asOf: string;
  weekStart: string;
  readingStreak: number;
  longestStreak: number;
  readingDaysDone: number;
  careDue: number;
  careOverdue: number;
  careFollowUpsThisWeek: number;
  sermonsInMotion: number;
  sermonsTouchedThisWeek: number;
  prayersOpen: number;
  prayersAnswered: number;
  tasksOpen: number;
  tasksDoneThisWeek: number;
  highlights: string[];
  lines: { label: string; value: string }[];
};

export function buildPersonalInsights(
  state: AppState,
  events: MetricEvent[] = [],
  asOf: Date = APP_TODAY,
): PersonalInsights {
  const day = appDayIso(asOf);
  const weekStart = appDayIso(subDays(asOf, 6));
  const weekEvents = events.filter((e) => {
    const created = e.createdAt.slice(0, 10);
    return created >= weekStart && created <= day;
  });

  const countType = (type: string) =>
    weekEvents.filter((e) => e.eventType === type).length;

  const careDue = state.care.filter((c) => c.nextFollowUp <= day).length;
  const careOverdue = state.care.filter((c) => c.nextFollowUp < day).length;
  const prayersOpen = state.prayers.filter((p) => !p.answered).length;
  const prayersAnswered = state.prayers.filter((p) => p.answered).length;
  const tasksOpen = state.tasks.filter((t) => !t.done).length;
  const sermonsInMotion = state.sermons.filter(
    (s) => s.status === 'outline' || s.status === 'draft' || s.status === 'ready',
  ).length;
  const readingDaysDone = state.reading.days.filter((d) => d.completed).length;

  const careFollowUpsThisWeek = countType('care_followup');
  const sermonsTouchedThisWeek = countType('sermon_edit');
  const tasksDoneThisWeek = countType('task_done');
  const readingLogged = countType('reading_day');

  const highlights: string[] = [];
  if (state.reading.streak > 0) {
    highlights.push(
      state.reading.streak === 1
        ? '1-day reading streak'
        : `${state.reading.streak}-day reading streak`,
    );
  }
  if (careFollowUpsThisWeek > 0) {
    highlights.push(
      careFollowUpsThisWeek === 1
        ? '1 care follow-up this week'
        : `${careFollowUpsThisWeek} care follow-ups this week`,
    );
  } else if (careDue > 0) {
    highlights.push(
      careDue === 1 ? '1 person still waiting' : `${careDue} people still waiting`,
    );
  }
  if (sermonsTouchedThisWeek > 0) {
    highlights.push(
      sermonsTouchedThisWeek === 1
        ? 'Touched a sermon this week'
        : `Sermon prep logged ${sermonsTouchedThisWeek} times`,
    );
  } else if (sermonsInMotion > 0) {
    highlights.push(
      sermonsInMotion === 1
        ? '1 sermon in motion'
        : `${sermonsInMotion} sermons in motion`,
    );
  }
  if (tasksDoneThisWeek > 0) {
    highlights.push(
      tasksDoneThisWeek === 1
        ? '1 desk task finished this week'
        : `${tasksDoneThisWeek} desk tasks finished this week`,
    );
  }
  if (highlights.length === 0) {
    highlights.push('Quiet week so far — the desk is ready when you are.');
  }

  const lines: PersonalInsights['lines'] = [
    {
      label: 'Reading',
      value: `${state.reading.streak} day streak · best ${state.reading.longestStreak}${
        readingLogged ? ` · ${readingLogged} logged this week` : ''
      }`,
    },
    {
      label: 'Care',
      value:
        careFollowUpsThisWeek > 0
          ? `${careFollowUpsThisWeek} follow-up${careFollowUpsThisWeek === 1 ? '' : 's'} logged · ${careDue} due`
          : `${careDue} due${careOverdue ? ` · ${careOverdue} overdue` : ''}`,
    },
    {
      label: 'Sermon prep',
      value:
        sermonsTouchedThisWeek > 0
          ? `${sermonsTouchedThisWeek} edit${sermonsTouchedThisWeek === 1 ? '' : 's'} this week · ${sermonsInMotion} in motion`
          : `${sermonsInMotion} in motion`,
    },
    {
      label: 'Prayer',
      value: `${prayersOpen} open · ${prayersAnswered} marked answered`,
    },
    {
      label: 'Tasks',
      value:
        tasksDoneThisWeek > 0
          ? `${tasksDoneThisWeek} done this week · ${tasksOpen} still open`
          : `${tasksOpen} open`,
    },
  ];

  return {
    asOf: day,
    weekStart,
    readingStreak: state.reading.streak,
    longestStreak: state.reading.longestStreak,
    readingDaysDone,
    careDue,
    careOverdue,
    careFollowUpsThisWeek,
    sermonsInMotion,
    sermonsTouchedThisWeek,
    prayersOpen,
    prayersAnswered,
    tasksOpen,
    tasksDoneThisWeek,
    highlights,
    lines,
  };
}

/** Fire-and-forget client logger. Safe to call from UI actions. */
export function logMetric(
  eventType: MetricEventType,
  refId?: string,
  meta?: Record<string, unknown>,
) {
  if (typeof window === 'undefined') return;
  void fetch('/api/metrics', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ eventType, refId, meta }),
  }).catch(() => undefined);
}

export function seedDemoEvents(asOf: Date = APP_TODAY): MetricEvent[] {
  /** Lightweight history so a fresh desk still shows a lived-in week. */
  const day = (offset: number) =>
    `${appDayIso(subDays(asOf, offset))}T0${Math.min(9, 8 + offset)}:30:00.000Z`;
  return [
    { eventType: 'reading_day', refId: 'r1', createdAt: day(5), meta: { day: 1 } },
    { eventType: 'reading_day', refId: 'r2', createdAt: day(4), meta: { day: 2 } },
    { eventType: 'care_followup', refId: 'c1', createdAt: day(3), meta: { name: 'Elena Rivera' } },
    { eventType: 'sermon_edit', refId: 's1', createdAt: day(2), meta: { status: 'draft' } },
    { eventType: 'task_done', refId: 't0', createdAt: day(2), meta: { title: 'Print bulletins' } },
    { eventType: 'reading_day', refId: 'r3', createdAt: day(1), meta: { day: 3 } },
    { eventType: 'prayer_answered', refId: 'p0', createdAt: day(1), meta: {} },
    {
      eventType: 'sermon_edit',
      refId: 's1',
      createdAt: `${format(asOf, 'yyyy-MM-dd')}T10:00:00.000Z`,
      meta: { status: 'draft' },
    },
  ];
}

export function parseEventRow(row: {
  id: number | string;
  event_type: string;
  ref_id: string | null;
  meta: Record<string, unknown> | string | null;
  created_at: string | Date;
}): MetricEvent {
  let meta: Record<string, unknown> = {};
  if (typeof row.meta === 'string') {
    try {
      meta = JSON.parse(row.meta) as Record<string, unknown>;
    } catch {
      meta = {};
    }
  } else if (row.meta && typeof row.meta === 'object') {
    meta = row.meta;
  }
  const createdAt =
    typeof row.created_at === 'string'
      ? row.created_at
      : row.created_at.toISOString();
  return {
    id: row.id,
    eventType: row.event_type,
    refId: row.ref_id,
    meta,
    createdAt,
  };
}

export function isMetricEventType(value: string): value is MetricEventType {
  return (
    value === 'care_followup' ||
    value === 'reading_day' ||
    value === 'prayer_answered' ||
    value === 'prayer_opened' ||
    value === 'sermon_edit' ||
    value === 'task_done' ||
    value === 'task_reopened' ||
    value === 'digest_saved'
  );
}

/** Avoid unused import if tree-shaken oddly — parseISO kept for callers. */
export function metricDay(iso: string) {
  return format(parseISO(iso), 'yyyy-MM-dd');
}
