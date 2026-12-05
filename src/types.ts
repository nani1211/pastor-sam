export type ThemePreference = 'light' | 'warm' | 'system';

export type Priority = 'high' | 'medium' | 'low';

export type CareKind = 'visit' | 'call' | 'prayer' | 'note';

export type EventKind = 'service' | 'meeting' | 'study' | 'care' | 'personal';

export interface Settings {
  displayName: string;
  theme: ThemePreference;
  churchName: string;
  weeklyFocus: string;
  /** Browser notifications for due care/tasks */
  remindersEnabled: boolean;
  /** Show and persist the morning care brief */
  digestsEnabled: boolean;
  /** Preferred hour (0–23) for the morning brief — used for copy and future delivery */
  morningDigestHour: number;
  /** Optional address for mailto / webhook digests */
  digestEmail: string;
  /** Optional personal outbound webhook for care/task events */
  webhookUrl: string;
  /** Show optional AI helper buttons (still works with local suggestions) */
  aiHelpersEnabled: boolean;
}

export interface Sermon {
  id: string;
  title: string;
  series: string;
  status: 'idea' | 'outline' | 'draft' | 'ready' | 'preached';
  scripture: string[];
  outline: string[];
  draftSections: { heading: string; body: string }[];
  updatedAt: string;
}

export interface CarePerson {
  id: string;
  name: string;
  phone?: string;
  situation: string;
  lastContact: string;
  nextFollowUp: string;
  kind: CareKind;
  notes: string;
  priority: Priority;
}

export interface CalendarEvent {
  id: string;
  title: string;
  kind: EventKind;
  start: string;
  end: string;
  location?: string;
  notes?: string;
}

export interface PrayerItem {
  id: string;
  title: string;
  detail: string;
  answered: boolean;
  createdAt: string;
}

export interface ReadingDay {
  day: number;
  passage: string;
  completed: boolean;
}

export interface ReadingPlan {
  name: string;
  streak: number;
  longestStreak: number;
  days: ReadingDay[];
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  priority: Priority;
  dueDate: string;
  done: boolean;
  area: 'ministry' | 'prep' | 'care' | 'admin' | 'personal';
}

export interface AppState {
  settings: Settings;
  sermons: Sermon[];
  care: CarePerson[];
  events: CalendarEvent[];
  prayers: PrayerItem[];
  reading: ReadingPlan;
  tasks: Task[];
}
