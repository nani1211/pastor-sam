import { useEffect, useState } from 'react';
import {
  buildPersonalInsights,
  type PersonalInsights,
} from '../lib/metrics';
import type { AppState } from '../types';

type Props = {
  state: AppState;
  compact?: boolean;
};

export function PersonalRhythm({ state, compact = false }: Props) {
  const [insights, setInsights] = useState<PersonalInsights>(() =>
    buildPersonalInsights(state),
  );
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setInsights(buildPersonalInsights(state));
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    void fetch('/api/metrics', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { insights?: PersonalInsights } | null) => {
        if (!cancelled && data?.insights) {
          setInsights(data.insights);
          setLoaded(true);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [state.reading.streak, state.care, state.tasks, state.prayers, state.sermons]);

  if (compact) {
    return (
      <div className="rhythm-strip list-enter">
        <p className="focus-label">Your rhythm</p>
        <p className="rhythm-highlights">{insights.highlights.slice(0, 2).join(' · ')}</p>
        {loaded && <p className="meta">Personal to this desk — not a church report.</p>}
      </div>
    );
  }

  return (
    <div className="rhythm-plane list-enter">
      <p className="focus-label">Your rhythm</p>
      <p className="rhythm-lede">
        Quiet notes on your own week — prayer, care, and prep. Nobody else sees this.
      </p>
      <p className="rhythm-highlights">{insights.highlights.join(' · ')}</p>
      <dl className="rhythm-lines">
        {insights.lines.map((line) => (
          <div key={line.label} className="rhythm-line">
            <dt>{line.label}</dt>
            <dd>{line.value}</dd>
          </div>
        ))}
      </dl>
      <p className="meta" style={{ marginTop: 12 }}>
        Week of {insights.weekStart} → {insights.asOf}
        {loaded ? ' · saved with your desk' : ''}
      </p>
    </div>
  );
}
