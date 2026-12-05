import { useEffect, useRef } from 'react';
import type { AppState } from '../types';
import { APP_TODAY } from '../lib/dates';
import { format } from 'date-fns';

const NOTIFIED_KEY = 'pastor-sam-notified-day';

function dueItems(state: AppState) {
  const day = format(APP_TODAY, 'yyyy-MM-dd');
  const care = state.care.filter((c) => c.nextFollowUp <= day);
  const tasks = state.tasks.filter((t) => !t.done && t.dueDate <= day);
  return { care, tasks };
}

export function useReminders(state: AppState) {
  const fired = useRef(false);

  useEffect(() => {
    if (!state.settings.remindersEnabled || fired.current) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    const { care, tasks } = dueItems(state);
    if (care.length === 0 && tasks.length === 0) return;

    const dayKey = format(APP_TODAY, 'yyyy-MM-dd');
    const already = localStorage.getItem(NOTIFIED_KEY);
    if (already === dayKey) return;

    const body = [
      care.length ? `${care.length} care follow-up${care.length === 1 ? '' : 's'}` : null,
      tasks.length ? `${tasks.length} task${tasks.length === 1 ? '' : 's'} due` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    const show = () => {
      try {
        new Notification('Pastor Sam — today’s follow-ups', {
          body,
          tag: `pastor-sam-${dayKey}`,
        });
        localStorage.setItem(NOTIFIED_KEY, dayKey);
        fired.current = true;
      } catch {
        /* ignore */
      }
    };

    if (Notification.permission === 'granted') {
      show();
    } else if (Notification.permission === 'default') {
      Notification.requestPermission().then((perm) => {
        if (perm === 'granted') show();
      });
    }
  }, [state]);
}

export function getDueSummary(state: AppState) {
  return dueItems(state);
}
