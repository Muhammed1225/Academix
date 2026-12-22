import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { Icon, cx } from '../components/ui';
import { useColleges, useCollegesLoaded } from '../catalogStore';
import { majorPassingScore } from '../data/majorScores';
import { estimatedCutoff } from '../data/admission';
import type { College } from '../data/types';
import { tr, useI18n } from '../i18n';

const admissionGroups = [
  { id: 'I', get name() { return tr('Group I'); }, get focus() { return tr('Engineering & IT'); } },
  { id: 'II', get name() { return tr('Group II'); }, get focus() { return tr('Economics & business'); } },
  { id: 'III', get name() { return tr('Group III'); }, get focus() { return tr('Humanities & social sciences'); } },
  { id: 'IV', get name() { return tr('Group IV'); }, get focus() { return tr('Biology & health sciences'); } },
  { id: 'V', get name() { return tr('Group V'); }, get focus() { return tr('Arts & aptitude specialties'); } },
] as const;

function ScoreTile({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-lg bg-surface-container-low p-2.5">
      <div className="text-[10px] text-on-surface-variant">{label}</div>
      <div className="mt-0.5 text-sm font-bold text-secondary">{value ?? '—'}</div>
    </div>
  );
}

function MajorDirectory({ college }: { college: College }) {
  const culture = useI18n((state) => state.culture);
  const [selectedGroup, setSelectedGroup] = useState<(typeof admissionGroups)[number]['id'] | null>(null);
  const [query, setQuery] = useState('');
  const normalizedQuery = query.toLowerCase();
  const majors = college.majors
    .filter((major) => selectedGroup === null || major.azAdmissionGroup === selectedGroup)
    .filter((major) => !normalizedQuery || [major.name, major.school, major.summary].flatMap((text) => [text, tr(text)])
      .join(' ').toLowerCase().includes(normalizedQuery));

  return (
    <div className="space-y-5">
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tr('Search major, keyword, or career...')}
          className="input pl-10"
        />
      </div>
      <div className="space-y-2.5">
        <p className="text-center text-sm font-semibold text-primary">{tr('Azerbaijani admission profession groups')}</p>
        <div
          aria-label={tr('Filter by Azerbaijani admission group')}
          className="mx-auto grid w-full max-w-6xl grid-cols-1 justify-items-center gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
        >
          {admissionGroups.map((group) => {
            const active = selectedGroup === group.id;

            return (
              <button
                key={group.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedGroup(active ? null : group.id)}
                className={cx(
                  'flex min-h-[36px] w-full max-w-[220px] flex-col items-center justify-center rounded-lg border px-2 py-1 text-sm font-semibold leading-4 transition-colors',
                  active
                    ? 'border-secondary bg-secondary text-white'
                    : 'border-outline-variant/60 bg-surface-container-low text-primary hover:bg-surface-container',
                )}
              >
                <span>{group.name}</span>
                <span className={cx('text-[10px] font-medium leading-3', active ? 'text-white/80' : 'text-on-surface-variant')}>
                  {group.focus}
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {majors.length === 0 ? (
        <p className="py-10 text-center text-sm text-on-surface-variant">
          {tr('No listed majors match this admission group and search.')}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {majors.map((major) => {
            const latestScore = [...(major.dimStyleIllustrativeScores ?? [])].sort((a, b) => b.year - a.year)[0];

            return (
              <article key={major.id} className="overflow-hidden rounded-xl border border-outline-variant/60 bg-white">
                <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-container via-secondary/80 to-[#86c7ce]">
                  <div className="absolute -right-8 -top-12 h-48 w-48 rounded-full border-[20px] border-white/15" />
                  <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-primary/60 to-transparent" />
                  <span className="absolute left-3 top-3 max-w-[65%] truncate rounded-full bg-white/95 px-3 py-1 text-[10px] font-semibold text-primary">
                    {tr(major.category)}
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-primary/80 px-3 py-1 text-[10px] font-semibold text-white">
                    {tr(major.tag)}
                  </span>
                  <Icon name="school" className="absolute bottom-4 left-4 !text-4xl text-white/90" />
                </div>
                <div className="p-4">
                  <h2 className="font-semibold text-primary">{tr(major.name)}</h2>
                  <p className="mt-1 text-xs text-on-surface-variant">{tr(major.school)}</p>
                  {major.admissionScores ? (
                    <>
                      {/* One card per programme: show only the kinds of places it had last year. */}
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        {major.admissionScores.stateScore != null && (
                          <ScoreTile label={tr('State-funded · {p0}', { p0: major.admissionScores.year })} value={major.admissionScores.stateScore} />
                        )}
                        {major.admissionScores.paidScore != null && (
                          <ScoreTile label={tr('Paid · {p0}', { p0: major.admissionScores.year })} value={major.admissionScores.paidScore} />
                        )}
                      </div>
                      {majorPassingScore(major) && (
                        <p className="mt-2 text-[11px] text-on-surface-variant">
                          {tr('{p0} estimate:', { p0: major.admissionScores.year + 1 })}{' '}
                          <strong className="text-secondary">{estimatedCutoff(majorPassingScore(major)!.points, major.admissionScores.stateScore)}</strong>
                          {major.admissionScores.popular && <span className="ml-1.5 rounded-full bg-secondary-fixed px-2 py-0.5 text-[10px] font-semibold text-secondary">{tr('Popular +{p0}', { p0: major.admissionScores.riskMargin })}</span>}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-lg bg-surface-container-low p-2.5">
                        <div className="text-[10px] text-on-surface-variant">{tr('Allotted slots')}</div>
                        <div className="mt-0.5 text-sm font-bold text-secondary">
                          {major.allocatedSeats?.toLocaleString(culture) ?? tr('Not listed')}
                        </div>
                      </div>
                      <ScoreTile label={latestScore ? tr('DIM estimate · {p0}', { p0: latestScore.year }) : tr('Estimated points')} value={latestScore?.points} />
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function MajorsPage() {
  const { collegeId, majorId } = useParams();
  const colleges = useColleges();
  const collegesLoaded = useCollegesLoaded();
  const college = colleges.find((item) => item.id === collegeId);

  if (!college && !collegesLoaded) return <div className="card p-10 text-center text-sm text-on-surface-variant" role="status">{tr('Loading…')}</div>;
  if (!college) return <Navigate to="/colleges" replace />;
  if (majorId) return <Navigate to={`/colleges/${college.id}/majors`} replace />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-on-surface-variant">
          <Link to="/colleges" className="hover:text-secondary">
            {tr('Explore Universities')}
          </Link>
          <Icon name="chevron_right" className="!text-[16px]" />
          <Link to={`/colleges/${college.id}`} className="hover:text-secondary">
            {tr(college.name)}
          </Link>
          <Icon name="chevron_right" className="!text-[16px]" />
          <span className="font-semibold text-primary">{tr('Majors & Academic Programs')}</span>
        </nav>
        <Link to={`/colleges/${college.id}`} className="btn-outline shrink-0">
          <Icon name="arrow_back" />
          {tr('University overview')}
        </Link>
      </div>

      <section className="space-y-5">
        <div>
          <p className="eyebrow">{tr(college.name)}</p>
          <h1 className="mt-1 font-headline text-3xl font-semibold text-primary">{tr('Majors Directory')}</h1>
          <p className="mt-1 text-sm text-on-surface-variant">
            {tr('Browse {p0} academic programs with last year\'s official DIM passing scores.', { p0: college.majorCount })}
          </p>
        </div>
        <MajorDirectory college={college} />
      </section>
    </div>
  );
}
