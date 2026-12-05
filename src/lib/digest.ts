import { format, parseISO } from 'date-fns';
import { APP_TODAY } from './dates';
import type { AppState, CarePerson, Priority, Task } from '../types';

export type DigestCareItem = {
  id: string;
  name: string;
  kind: CarePerson['kind'];
  priority: Priority;
  situation: string;
  nextFollowUp: string;
  overdueDays: number;
  phone?: string;
};

export type DigestTaskItem = {
  id: string;
  title: string;
  priority: Priority;
  dueDate: string;
  area: Task['area'];
};

export type MorningDigest = {
  date: string;
  pastorName: string;
  churchName: string;
  focus: string;
  overdueCare: DigestCareItem[];
  dueTodayCare: DigestCareItem[];
  dueTasks: DigestTaskItem[];
  todayEvents: { id: string; title: string; start: string; kind: string }[];
  reading: { passage: string; streak: number; planName: string } | null;
  summary: string;
  plainText: string;
  subject: string;
};

function dayIso(asOf: Date = APP_TODAY) {
  return format(asOf, 'yyyy-MM-dd');
}

function daysBetween(earlier: string, later: string) {
  const a = parseISO(earlier);
  const b = parseISO(later);
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86_400_000));
}

function careItem(person: CarePerson, asOfIso: string): DigestCareItem {
  return {
    id: person.id,
    name: person.name,
    kind: person.kind,
    priority: person.priority,
    situation: person.situation,
    nextFollowUp: person.nextFollowUp,
    overdueDays: daysBetween(person.nextFollowUp, asOfIso),
    phone: person.phone,
  };
}

function priorityRank(p: Priority) {
  return p === 'high' ? 0 : p === 'medium' ? 1 : 2;
}

/** Build the personal morning brief from desk state. Pure — no I/O. */
export function buildMorningDigest(
  state: AppState,
  asOf: Date = APP_TODAY,
): MorningDigest {
  const date = dayIso(asOf);
  const overdueCare = state.care
    .filter((c) => c.nextFollowUp < date)
    .map((c) => careItem(c, date))
    .sort(
      (a, b) =>
        priorityRank(a.priority) - priorityRank(b.priority) ||
        a.nextFollowUp.localeCompare(b.nextFollowUp),
    );

  const dueTodayCare = state.care
    .filter((c) => c.nextFollowUp === date)
    .map((c) => careItem(c, date))
    .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority));

  const dueTasks = state.tasks
    .filter((t) => !t.done && t.dueDate <= date)
    .map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      dueDate: t.dueDate,
      area: t.area,
    }))
    .sort(
      (a, b) =>
        priorityRank(a.priority) - priorityRank(b.priority) ||
        a.dueDate.localeCompare(b.dueDate),
    );

  const todayEvents = state.events
    .filter((e) => e.start.slice(0, 10) === date)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((e) => ({
      id: e.id,
      title: e.title,
      start: e.start,
      kind: e.kind,
    }));

  const nextReading = state.reading.days.find((d) => !d.completed);
  const reading = nextReading
    ? {
        passage: nextReading.passage,
        streak: state.reading.streak,
        planName: state.reading.name,
      }
    : null;

  const pastorName = state.settings.displayName || 'Pastor Sam';
  const churchName = state.settings.churchName || '';
  const focus = state.settings.weeklyFocus?.trim() || 'Keep the week simple and present.';

  const careTotal = overdueCare.length + dueTodayCare.length;
  const parts: string[] = [];
  if (careTotal > 0) {
    parts.push(
      careTotal === 1 ? '1 person needs a follow-up' : `${careTotal} people need follow-ups`,
    );
  }
  if (dueTasks.length > 0) {
    parts.push(dueTasks.length === 1 ? '1 task due' : `${dueTasks.length} tasks due`);
  }
  if (todayEvents.length > 0) {
    parts.push(
      todayEvents.length === 1 ? '1 thing on the calendar' : `${todayEvents.length} on the calendar`,
    );
  }
  const summary =
    parts.length > 0 ? parts.join(' · ') : 'Quiet morning — nothing overdue on the desk.';

  const lines: string[] = [
    `Morning brief — ${format(asOf, 'EEEE, MMMM d')}`,
    pastorName + (churchName ? ` · ${churchName}` : ''),
    '',
    `Focus: ${focus}`,
    '',
  ];

  if (overdueCare.length) {
    lines.push('Overdue care');
    for (const c of overdueCare) {
      const lag =
        c.overdueDays === 1 ? '1 day overdue' : `${c.overdueDays} days overdue`;
      lines.push(`- ${c.name} (${c.kind}, ${c.priority}) — ${lag}`);
      lines.push(`  ${c.situation}`);
    }
    lines.push('');
  }

  if (dueTodayCare.length) {
    lines.push('Due today');
    for (const c of dueTodayCare) {
      lines.push(`- ${c.name} (${c.kind}) — ${c.situation}`);
    }
    lines.push('');
  }

  if (dueTasks.length) {
    lines.push('Tasks');
    for (const t of dueTasks) {
      lines.push(`- ${t.title} (${t.dueDate})`);
    }
    lines.push('');
  }

  if (todayEvents.length) {
    lines.push('Today');
    for (const e of todayEvents) {
      lines.push(`- ${format(parseISO(e.start), 'h:mm a')} ${e.title}`);
    }
    lines.push('');
  }

  if (reading) {
    lines.push(`Reading: ${reading.passage} (${reading.streak} day streak · ${reading.planName})`);
    lines.push('');
  }

  lines.push('— Pastor Sam (your personal desk)');

  return {
    date,
    pastorName,
    churchName,
    focus,
    overdueCare,
    dueTodayCare,
    dueTasks,
    todayEvents,
    reading,
    summary,
    plainText: lines.join('\n'),
    subject: `Morning brief · ${format(asOf, 'MMM d')} · ${summary}`,
  };
}

export function appTodayIso(asOf: Date = APP_TODAY) {
  return dayIso(asOf);
}

export function mailtoForDigest(digest: MorningDigest, toEmail?: string | null) {
  const to = (toEmail || '').trim();
  const params = new URLSearchParams({
    subject: digest.subject,
    body: digest.plainText,
  });
  return `mailto:${encodeURIComponent(to)}?${params.toString()}`;
}
