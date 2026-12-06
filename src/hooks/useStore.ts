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

const STORAGE_PREFIX = 'pastor-sam-app-v3:';
const LEGACY_UNSCOPED_KEYS = ['pastor-sam-app-v2', 'pastor-sam-app-v1'] as const;

export type SyncStatus = 'loading' | 'local' | 'synced' | 'saving' | 'error';

type MeResponse =
  | {
      signedIn: true;
      kind?: string;
      sub?: string;
      name?: string;
      email?: string;
      simulated?: boolean;
      stage?: string;
    }
  | { signedIn?: false; reason?: string }
  | null;

function storageKeyFor(ownerKey: string) {
  return `${STORAGE_PREFIX}${ownerKey}`;
}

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

/** Load only identity-scoped cache — never unscoped legacy keys. */
function loadLocalFor(ownerKey: string | null): AppState {
  if (!ownerKey || typeof window === 'undefined') {
    return structuredClone(SAMPLE_STATE);
  }
  try {
    const raw = localStorage.getItem(storageKeyFor(ownerKey));
    if (!raw) return structuredClone(SAMPLE_STATE);
    return mergeLoaded(JSON.parse(raw) as AppState);
  } catch {
    return structuredClone(SAMPLE_STATE);
  }
}

function saveLocalFor(ownerKey: string | null, state: AppState) {
  if (!ownerKey || typeof window === 'undefined') return;
  localStorage.setItem(storageKeyFor(ownerKey), JSON.stringify(state));
}

/** Drop unscoped legacy caches so they cannot seed another account. */
function clearUnscopedLegacy() {
  if (typeof window === 'undefined') return;
  for (const key of LEGACY_UNSCOPED_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }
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
  const [state, setState] = useState<AppState>(() => structuredClone(SAMPLE_STATE));
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');
  const [viewerName, setViewerName] = useState<string | null>(null);
  const [ownerKey, setOwnerKey] = useState<string | null>(null);
  const [cloudReady, setCloudReady] = useState(false);
  const hydrated = useRef(false);
  const ownerKeyRef = useRef<string | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    hydrated.current = false;
    setSyncStatus('loading');
    setCloudReady(false);

    (async () => {
      clearUnscopedLegacy();

      const me = (await fetch('/api/me', { credentials: 'same-origin' })
        .then((r) => r.json())
        .catch(() => null)) as MeResponse;

      if (cancelled) return;

      const signedIn = Boolean(me && 'signedIn' in me && me.signedIn);
      const sub =
        signedIn && me && 'sub' in me && typeof me.sub === 'string' && me.sub.trim()
          ? me.sub.trim()
          : null;

      // Without a stable sub, keep an ephemeral guest key — never reuse unscoped desk data.
      const nextOwner = sub ?? (signedIn ? null : 'signed-out');
      if (!nextOwner) {
        // Signed-in but missing sub — refuse to sync local caches into the cloud.
        setOwnerKey(null);
        ownerKeyRef.current = null;
        setViewerName(me && 'name' in me ? me.name || 'Pastor Sam' : null);
        setState(structuredClone(SAMPLE_STATE));
        setCloudReady(false);
        setSyncStatus('local');
        hydrated.current = true;
        return;
      }

      if (ownerKeyRef.current && ownerKeyRef.current !== nextOwner) {
        // Identity changed: drop in-memory desk before loading the new owner.
        setState(structuredClone(SAMPLE_STATE));
      }
      ownerKeyRef.current = nextOwner;
      setOwnerKey(nextOwner);
      if (signedIn) {
        setViewerName((me && 'name' in me && me.name) || 'Pastor Sam');
      } else {
        setViewerName(null);
      }

      const remote = await fetchDesk();
      if (cancelled) return;

      if (remote.ok && signedIn && sub) {
        setCloudReady(true);
        if (remote.state) {
          const merged = mergeLoaded(remote.state);
          setState(merged);
          saveLocalFor(nextOwner, merged);
          setSyncStatus('synced');
        } else {
          // Empty cloud desk: seed from this owner's scoped cache or sample — never unscoped.
          const local = loadLocalFor(nextOwner);
          setState(local);
          saveLocalFor(nextOwner, local);
          const saved = await putDesk(local);
          setSyncStatus(saved ? 'synced' : 'local');
        }
      } else {
        setCloudReady(false);
        const local = loadLocalFor(nextOwner);
        setState(local);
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
    const key = ownerKeyRef.current;
    saveLocalFor(key, state);
    if (!cloudReady || !key || key === 'signed-out') {
      setSyncStatus((s) => (s === 'loading' ? s : 'local'));
      return;
    }
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSyncStatus('saving');
    saveTimer.current = setTimeout(() => {
      // Only PUT if identity is still the same owner that hydrated this desk.
      if (ownerKeyRef.current !== key) return;
      void putDesk(state).then((ok) => {
        if (ownerKeyRef.current !== key) return;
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
    saveLocalFor(ownerKeyRef.current, fresh);
  }, []);

  const syncNow = useCallback(async () => {
    if (!cloudReady || !ownerKeyRef.current || ownerKeyRef.current === 'signed-out') return;
    setSyncStatus('saving');
    const ok = await putDesk(state);
    setSyncStatus(ok ? 'synced' : 'error');
  }, [cloudReady, state]);

  return {
    state,
    syncStatus,
    cloudReady,
    viewerName,
    ownerKey,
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
