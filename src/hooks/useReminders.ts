import { useEffect, useRef } from 'react';
import type { AppState } from '../types';
import { APP_TODAY } from '../lib/dates';
import { format } from 'date-fns';

function notifiedKey(ownerKey: string | null) {
  return ownerKey
    ? `pastor-sam-notified-day:${ownerKey}`
    : 'pastor-sam-notified-day:unsigned';
}

function dueItems(state: AppState) {
  const day = format(APP_TODAY, 'yyyy-MM-dd');
  const care = state.care.filter((c) => c.nextFollowUp <= day);
  const tasks = state.tasks.filter((t) => !t.done && t.dueDate <= day);
  return { care, tasks };
}

export function useReminders(state: AppState, ownerKey: string | null = null) {
  const fired = useRef(false);

  useEffect(() => {
    fired.current = false;
  }, [ownerKey]);

  useEffect(() => {
    if (!state.settings.remindersEnabled || fired.current) return;
    if (typeof window === 'undefined' || !('Notification' in window)) return;

    const { care, tasks } = dueItems(state);
    if (care.length === 0 && tasks.length === 0) return;

    const dayKey = format(APP_TODAY, 'yyyy-MM-dd');
    const storageKey = notifiedKey(ownerKey);
    const already = localStorage.getItem(storageKey);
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
          tag: `pastor-sam-${ownerKey || 'unsigned'}-${dayKey}`,
        });
        localStorage.setItem(storageKey, dayKey);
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
  }, [state, ownerKey]);
}

export function getDueSummary(state: AppState) {
  return dueItems(state);
}
