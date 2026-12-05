import { useCallback, useEffect, useRef, useState } from 'react';
import { SAMPLE_STATE } from '../data/sample';
import { appDayIso } from '../lib/dates';
import { logMetric } from '../lib/metrics';
import type {
  AppState,
  CarePerson,
  PrayerItem,
  Sermon,
  Settings,
  Task,
} from '../types';

const STORAGE_KEY = 'pastor-sam-app-v2';

export type SyncStatus = 'loading' | 'local' | 'synced' | 'saving' | 'error';

function mergeLoaded(parsed: Partial<AppState>): AppState {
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
}

function loadLocal(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacy = localStorage.getItem('pastor-sam-app-v1');
      if (legacy) {
        const parsed = JSON.parse(legacy) as AppState;
        return mergeLoaded(parsed);
      }
      return structuredClone(SAMPLE_STATE);
    }
    return mergeLoaded(JSON.parse(raw) as AppState);
  } catch {
    return structuredClone(SAMPLE_STATE);
  }
}

function saveLocal(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

async function fetchDesk(): Promise<{ state: AppState | null; ok: boolean }> {
  try {
    const res = await fetch('/api/desk', { credentials: 'same-origin' });
    if (!res.ok) return { state: null, ok: false };
    const data = (await res.json()) as { state: AppState | null };
    return { state: data.state, ok: true };
  } catch {
    return { state: null, ok: false };
  }
}

async function putDesk(state: AppState): Promise<boolean> {
  try {
    const res = await fetch('/api/desk', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ state }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function useStore() {
  const [state, setState] = useState<AppState>(() =>
    typeof window === 'undefined' ? structuredClone(SAMPLE_STATE) : loadLocal(),
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');
  const [viewerName, setViewerName] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const hydrated = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const me = await fetch('/api/me', { credentials: 'same-origin' })
        .then((r) => r.json())
        .catch(() => null) as
        | { signedIn?: boolean; name?: string; simulated?: boolean }
        | null;

      if (cancelled) return;
      if (me?.signedIn) {
        setViewerName(me.name || 'Pastor Sam');
      }

      const remote = await fetchDesk();
      if (cancelled) return;

      if (remote.ok) {
        setCloudReady(true);
        if (remote.state) {
          const merged = mergeLoaded(remote.state);
          setState(merged);
          saveLocal(merged);
          setSyncStatus('synced');
        } else {
          const local = loadLocal();
          setState(local);
          const saved = await putDesk(local);
          setSyncStatus(saved ? 'synced' : 'local');
        }
      } else {
        setCloudReady(false);
        setState(loadLocal());
        setSyncStatus('local');
      }
      hydrated.current = true;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    saveLocal(state);
    if (!cloudReady) {
      setSyncStatus('local');
      return;
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSyncStatus('saving');
    saveTimer.current = setTimeout(() => {
      void putDesk(state).then((ok) => {
        setSyncStatus(ok ? 'synced' : 'error');
      });
    }, 500);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [state, cloudReady]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
  }, []);

  const updateSermon = useCallback((id: string, patch: Partial<Sermon>) => {
    setState((s) => {
      const current = s.sermons.find((sermon) => sermon.id === id);
      if (
        current &&
        (patch.status !== undefined ||
          patch.draftSections !== undefined ||
          patch.outline !== undefined)
      ) {
        logMetric('sermon_edit', id, {
          status: patch.status ?? current.status,
          title: current.title,
        });
      }
      return {
        ...s,
        sermons: s.sermons.map((sermon) =>
          sermon.id === id
            ? { ...sermon, ...patch, updatedAt: new Date().toISOString() }
            : sermon,
        ),
      };
    });
  }, []);

  const updateCare = useCallback((id: string, patch: Partial<CarePerson>) => {
    setState((s) => {
      const current = s.care.find((person) => person.id === id);
      if (
        current &&
        (patch.nextFollowUp !== undefined || patch.lastContact !== undefined)
      ) {
        logMetric('care_followup', id, {
          name: current.name,
          kind: patch.kind ?? current.kind,
          nextFollowUp: patch.nextFollowUp ?? current.nextFollowUp,
        });
      }
      return {
        ...s,
        care: s.care.map((person) =>
          person.id === id ? { ...person, ...patch } : person,
        ),
      };
    });
  }, []);

  const togglePrayer = useCallback((id: string) => {
    setState((s) => {
      const current = s.prayers.find((p) => p.id === id);
      if (current) {
        logMetric(current.answered ? 'prayer_opened' : 'prayer_answered', id, {
          title: current.title,
        });
      }
      return {
        ...s,
        prayers: s.prayers.map((p) =>
          p.id === id ? { ...p, answered: !p.answered } : p,
        ),
      };
    });
  }, []);

  const addPrayer = useCallback((item: Omit<PrayerItem, 'id' | 'createdAt' | 'answered'>) => {
    const next: PrayerItem = {
      ...item,
      id: `p-${Date.now()}`,
      answered: false,
      createdAt: appDayIso(),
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
      if (completedCount > prevCompleted) {
        streak += 1;
        logMetric('reading_day', `day-${day}`, { day });
      } else if (completedCount < prevCompleted) {
        streak = Math.max(0, streak - 1);
      }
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
    setState((s) => {
      const current = s.tasks.find((t) => t.id === id);
      if (current) {
        logMetric(current.done ? 'task_reopened' : 'task_done', id, {
          title: current.title,
          area: current.area,
        });
      }
      return {
        ...s,
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      };
    });
  }, []);

  const addTask = useCallback((task: Omit<Task, 'id' | 'done'>) => {
    const next: Task = { ...task, id: `t-${Date.now()}`, done: false };
    setState((s) => ({ ...s, tasks: [next, ...s.tasks] }));
  }, []);

  const resetSample = useCallback(() => {
    const fresh = structuredClone(SAMPLE_STATE);
    setState(fresh);
    saveLocal(fresh);
  }, []);

  const syncNow = useCallback(async () => {
    if (!cloudReady) return;
    setSyncStatus('saving');
    const ok = await putDesk(state);
    setSyncStatus(ok ? 'synced' : 'error');
  }, [cloudReady, state]);

  return {
    state,
    syncStatus,
    cloudReady,
    viewerName,
    updateSettings,
    updateSermon,
    updateCare,
    togglePrayer,
    addPrayer,
    markReadingDay,
    toggleTask,
    addTask,
    resetSample,
    syncNow,
  };
}

export type StoreApi = ReturnType<typeof useStore>;
