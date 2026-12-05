import { useCallback, useEffect, useState } from 'react';
import { SAMPLE_STATE } from '../data/sample';
import type {
  AppState,
  CarePerson,
  PrayerItem,
  Sermon,
  Settings,
  Task,
} from '../types';

const STORAGE_KEY = 'pastor-sam-app-v1';

function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(SAMPLE_STATE);
    const parsed = JSON.parse(raw) as AppState;
    const sampleById = Object.fromEntries(SAMPLE_STATE.care.map((c) => [c.id, c]));
    const care = (parsed.care ?? SAMPLE_STATE.care).map((person) => ({
      ...sampleById[person.id],
      ...person,
      phone: person.phone || sampleById[person.id]?.phone,
    }));
    return {
      ...structuredClone(SAMPLE_STATE),
      ...parsed,
      settings: { ...SAMPLE_STATE.settings, ...parsed.settings },
      reading: { ...SAMPLE_STATE.reading, ...parsed.reading },
      care,
    };
  } catch {
    return structuredClone(SAMPLE_STATE);
  }
}

function saveState(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function useStore() {
  const [state, setState] = useState<AppState>(() => loadState());

  useEffect(() => {
    saveState(state);
  }, [state]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const updateSermon = useCallback((id: string, patch: Partial<Sermon>) => {
    setState((s) => ({
      ...s,
      sermons: s.sermons.map((sermon) =>
        sermon.id === id
          ? { ...sermon, ...patch, updatedAt: new Date().toISOString() }
          : sermon,
      ),
    }));
  }, []);

  const updateCare = useCallback((id: string, patch: Partial<CarePerson>) => {
    setState((s) => ({
      ...s,
      care: s.care.map((person) =>
        person.id === id ? { ...person, ...patch } : person,
      ),
    }));
  }, []);

  const togglePrayer = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      prayers: s.prayers.map((p) =>
        p.id === id ? { ...p, answered: !p.answered } : p,
      ),
    }));
  }, []);

  const addPrayer = useCallback((item: Omit<PrayerItem, 'id' | 'createdAt' | 'answered'>) => {
    const next: PrayerItem = {
      ...item,
      id: `p-${Date.now()}`,
      answered: false,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((s) => ({ ...s, prayers: [next, ...s.prayers] }));
  }, []);

  const markReadingDay = useCallback((day: number) => {
    setState((s) => {
      const days = s.reading.days.map((d) =>
        d.day === day ? { ...d, completed: !d.completed } : d,
      );
      const completedCount = days.filter((d) => d.completed).length;
      const prevCompleted = s.reading.days.filter((d) => d.completed).length;
      let streak = s.reading.streak;
      if (completedCount > prevCompleted) streak += 1;
      else if (completedCount < prevCompleted) streak = Math.max(0, streak - 1);
      return {
        ...s,
        reading: {
          ...s.reading,
          days,
          streak,
          longestStreak: Math.max(s.reading.longestStreak, streak),
        },
      };
    });
  }, []);

  const toggleTask = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
    }));
  }, []);

  const addTask = useCallback((task: Omit<Task, 'id' | 'done'>) => {
    const next: Task = { ...task, id: `t-${Date.now()}`, done: false };
    setState((s) => ({ ...s, tasks: [next, ...s.tasks] }));
  }, []);

  const resetSample = useCallback(() => {
    const fresh = structuredClone(SAMPLE_STATE);
    setState(fresh);
    saveState(fresh);
  }, []);

  return {
    state,
    updateSettings,
    updateSermon,
    updateCare,
    togglePrayer,
    addPrayer,
    markReadingDay,
    toggleTask,
    addTask,
    resetSample,
  };
}

export type StoreApi = ReturnType<typeof useStore>;
