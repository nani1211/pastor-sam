import {
  addDays,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
} from 'date-fns';

/** Anchor “today” for sample demos: Saturday Dec 5, 2026. */
export const APP_TODAY = parseISO('2026-12-05T12:00:00');

export function formatDayLabel(date: Date | string) {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (isSameDay(d, APP_TODAY)) return 'Today';
  return format(d, 'EEE, MMM d');
}

export function formatTime(date: string) {
  return format(parseISO(date), 'h:mm a');
}

export function formatTimeRange(start: string, end: string) {
  return `${formatTime(start)} – ${formatTime(end)}`;
}

/** “Today at 2:00 PM” or “Dec 4, 7:02 PM” */
export function formatHumanDateTime(date: string | Date, now: Date = APP_TODAY) {
  const d = typeof date === 'string' ? parseISO(date) : date;
  const time = format(d, 'h:mm a');
  if (isSameDay(d, now)) return `Today at ${time}`;
  return `${format(d, 'MMM d')}, ${time}`;
}

export function formatHumanDate(date: string | Date, now: Date = APP_TODAY) {
  const d = typeof date === 'string' ? parseISO(date) : date;
  if (isSameDay(d, now)) return 'Today';
  return format(d, 'MMM d');
}

/** Monday-start week so Saturday prep still includes upcoming Sunday services. */
export function weekDays(from: Date = APP_TODAY) {
  const start = startOfWeek(from, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** True only for the desk’s anchored “today” (demo day), never OR’d with the wall clock. */
export function isAppToday(date: string | Date) {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return isSameDay(d, APP_TODAY);
}

export function eventKindLabel(kind: string) {
  switch (kind) {
    case 'service':
      return 'Service';
    case 'meeting':
      return 'Meeting';
    case 'study':
      return 'Study';
    case 'care':
      return 'Care';
    case 'personal':
      return 'Personal';
    default:
      return kind;
  }
}

export function careKindLabel(kind: string) {
  switch (kind) {
    case 'visit':
      return 'Visit';
    case 'call':
      return 'Call';
    case 'prayer':
      return 'Prayer';
    case 'note':
      return 'Note';
    default:
      return kind;
  }
}

export function dueLabel(dueDate: string) {
  const d = parseISO(dueDate);
  if (isSameDay(d, APP_TODAY)) return 'Due today';
  return format(d, 'MMM d');
}

/** ISO calendar day for the demo “today” (and live today when used without override). */
export function appDayIso(from: Date = APP_TODAY) {
  return format(from, 'yyyy-MM-dd');
}
