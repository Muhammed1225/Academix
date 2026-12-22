import { estimatedCutoff } from '../data/admission';
import { majorPassingScore } from '../data/majorScores';
import type { Major } from '../data/types';
import { tr } from '../i18n';

/** "2026 passing score: 674.1 · 2027 estimate: 679.1" (estimate = C + b). */
export function MajorPassingScoreLine({ major }: { major: Major }) {
  const score = majorPassingScore(major);
  if (!score) return <span className="mt-1 block text-[11px] text-on-surface-variant">{tr('Point requirements unavailable')}</span>;
  return (
    <div className="mt-1 grid grid-cols-2 gap-1.5 text-[11px]">
      <span className="text-on-surface-variant">{tr('{p0} passing score:', { p0: score.year })} <strong className="text-primary">{score.points}</strong></span>
      <span className="text-secondary">{tr('{p0} estimate:', { p0: score.year + 1 })} <strong>{estimatedCutoff(score.points, score.stateScore)}</strong></span>
    </div>
  );
}

export function PassingScoreNote() {
  return (
    <p className="pt-1 text-[10px] leading-relaxed text-on-surface-variant">
      {tr('Official DIM passing scores from the "Abituriyent" journal (state-funded places, out of 700). The estimate adds a 5-point risk margin for popular programmes (600+).')}
    </p>
  );
}
