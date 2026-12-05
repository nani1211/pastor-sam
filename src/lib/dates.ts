import {
  addDays,
  format,
  isSameDay,
  isToday,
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

/** Monday-start week so Saturday prep still includes upcoming Sunday services. */
export function weekDays(from: Date = APP_TODAY) {
  const start = startOfWeek(from, { weekStartsOn: 1 });
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function isAppToday(date: string | Date) {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return isSameDay(d, APP_TODAY) || isToday(d);
}

export function dueLabel(dueDate: string) {
  const d = parseISO(dueDate);
  if (isSameDay(d, APP_TODAY)) return 'Due today';
  return format(d, 'MMM d');
}
