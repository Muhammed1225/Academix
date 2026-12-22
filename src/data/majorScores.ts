import type { Major } from './types';

/** Last year's passing score of a major: the official state-funded one, else paid, else a legacy estimate. */
export function majorPassingScore(major: Major) {
  const official = major.admissionScores;
  if (official) {
    const points = official.stateScore ?? official.paidScore;
    return points == null ? undefined : { year: official.year, points, stateScore: official.stateScore };
  }
  const latest = [...(major.dimStyleIllustrativeScores ?? [])].sort((a, b) => b.year - a.year)[0];
  return latest ? { year: latest.year, points: latest.points, stateScore: latest.points } : undefined;
}

/** The university's most contested majors first (highest passing score). */
export function topMajors(majors: Major[], count: number) {
  return [...majors]
    .sort((a, b) => (majorPassingScore(b)?.points ?? -1) - (majorPassingScore(a)?.points ?? -1))
    .slice(0, count);
}
