import { tr } from '../i18n';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { Icon } from '../components/ui';
import {
  isAdmissionPredictionRequest,
  predictAdmission,
  type AdmissionPredictionRequest,
  type AdmissionPlaces,
  type AdmissionPredictionResult,
  type AdmissionProgramResult,
} from '../data/admission';

type SortOrder = 'probability-desc' | 'university' | 'profession';

function titleForRequest(request: AdmissionPredictionRequest) {
  if (request.university && request.profession) return tr('{p0} at {p1}', { p0: tr(request.profession), p1: tr(request.university) });
  if (request.university) return tr('Programmes at {p0}', { p0: tr(request.university) });
  if (request.profession) return tr('{p0} across universities', { p0: tr(request.profession) });
  return tr('Your university possibilities');
}

export default function AdmissionResultsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const locationState: unknown = location.state;
  const stateRequest = locationState && typeof locationState === 'object' && 'request' in locationState
    ? locationState.request
    : undefined;
  const request = isAdmissionPredictionRequest(stateRequest) ? stateRequest : null;
  const [result, setResult] = useState<AdmissionPredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('probability-desc');

  useEffect(() => {
    if (!request) return;
    let active = true;
    setLoading(true);
    setError('');
    setResult(null);
    predictAdmission(request)
      .then((prediction) => {
        if (active) setResult(prediction);
      })
      .catch(() => {
        if (active) setError(tr('We could not load admission comparisons. Please try again later.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [request]);

  const programs = useMemo(() => {
    // The backend already narrows the list to the chosen university / profession.
    const filtered = (result?.programs ?? []).filter((program) =>
      `${program.university} ${tr(program.university)} ${program.profession}`.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()),
    );
    return [...filtered].sort((first, second) => {
      if (sortOrder === 'university') return first.university.localeCompare(second.university);
      if (sortOrder === 'profession') return first.profession.localeCompare(second.profession);
      return (second.estimatedProbability ?? -1) - (first.estimatedProbability ?? -1);
    });
  }, [filter, result, sortOrder]);

  const returnToCalculator = () => {
    navigate('/colleges', { state: request ? { admissionCalculatorRequest: request } : null });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="eyebrow text-secondary">{tr('Admission planner')}</p>
          <h1 className="mt-1 font-headline text-3xl font-semibold text-primary">{tr('University admission results')}</h1>
          <p className="mt-2 max-w-3xl text-on-surface-variant">
            {request ? titleForRequest(request) : tr('Your submitted examination details and comparisons will appear here.')}
          </p>
        </div>
        <button type="button" onClick={returnToCalculator} className="btn-outline shrink-0">
          <Icon name="arrow_back" /> {tr('Adjust scores')}
        </button>
      </header>

      {request ? (
        <>
          <section className="card p-5 sm:p-6" aria-labelledby="score-summary-heading">
            <h2 id="score-summary-heading" className="font-semibold text-primary">{tr('Your examination summary')}</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <SummaryTile label={tr('Profession group')} value={request.professionGroup} />
              <SummaryTile label={tr('Graduation exam')} value={`${request.graduationExamScore} / 300`} />
              <SummaryTile label={tr('Admission exam')} value={`${request.admissionExamScore} / 400`} />
            </div>
            <p className="mt-3 text-sm text-on-surface-variant">
              {tr('Total score (S):')} <strong className="text-primary">{request.graduationExamScore + request.admissionExamScore} / 700</strong>
            </p>
            {(request.university || request.profession) && (
              <p className="mt-4 text-sm text-on-surface-variant">
                {[
                  request.university && `University: ${request.university}`,
                  request.profession && `Profession: ${request.profession}`,
                ].filter(Boolean).join(' · ')}
              </p>
            )}
          </section>

          <section className="space-y-4" aria-labelledby="programme-results-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="programme-results-heading" className="font-headline text-xl font-semibold text-primary">
                  {titleForRequest(request)}
                </h2>
                <p className="mt-1 text-sm text-on-surface-variant">
                  {tr('Chances use only the {p0} official DIM passing scores: P = 1 / (1 + e^(−k·(S − C))), k = {p1}, C = passing score + b (b = 5 for popular programmes).', {
                    p0: result?.year ?? '',
                    p1: result?.sensitivity ?? 0.08,
                  })}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label>
                  <span className="sr-only">{tr('Filter programmes')}</span>
                  <input
                    value={filter}
                    onChange={(event) => setFilter(event.target.value)}
                    placeholder={tr('Filter results')}
                    className="input !py-2 text-sm"
                  />
                </label>
                <label>
                  <span className="sr-only">{tr('Sort programmes')}</span>
                  <select
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value as SortOrder)}
                    className="input !py-2 text-sm"
                  >
                    <option value="probability-desc">{tr('Sort by chance')}</option>
                    <option value="university">{tr('Sort by university')}</option>
                    <option value="profession">{tr('Sort by profession')}</option>
                  </select>
                </label>
              </div>
            </div>

            {loading ? (
              <div role="status" className="card p-8 text-center text-sm text-on-surface-variant">
                <Icon name="progress_activity" className="animate-spin text-secondary" />
                <p className="mt-2">{tr('Loading admission comparisons…')}</p>
              </div>
            ) : error ? (
              <div role="alert" className="card p-6 text-center text-sm text-error">{error}</div>
            ) : programs.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {programs.map((program) => (
                  <ProgramCard key={program.majorId ?? `${program.university}-${program.profession}`} program={program} />
                ))}
              </div>
            ) : (
              <div className="card p-6 sm:p-8">
                <div className="mx-auto max-w-2xl text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-secondary-fixed text-secondary">
                    <Icon name="query_stats" />
                  </span>
                  <h3 className="mt-4 font-semibold text-primary">
                    {result ? tr('No matching programmes found') : tr('Admission predictions are not connected yet')}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                    {result
                      ? tr('Try adjusting your search or exam selections.')
                      : tr('Your scores are ready, but reliable admission probabilities and historical cutoffs will appear once the prediction algorithm and verified admissions data are integrated. No chance estimates are shown until then.')}
                  </p>
                  {!result && <p className="mt-3 text-xs text-on-surface-variant">{tr('No estimates or admission thresholds have been fabricated.')}</p>}
                </div>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="card p-8 text-center">
          <h2 className="font-semibold text-primary">{tr('Calculator details unavailable')}</h2>
          <p className="mt-2 text-sm text-on-surface-variant">{tr('Return to the university page to enter your profession group and exam scores.')}</p>
          <button type="button" onClick={returnToCalculator} className="btn-primary mt-4">{tr('Open calculator')} <Icon name="arrow_forward" /></button>
        </section>
      )}
    </div>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-container-low p-4">
      <p className="text-xs font-medium text-on-surface-variant">{label}</p>
      <p className="mt-1 font-semibold text-primary">{value}</p>
    </div>
  );
}

function isPercent(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100;
}

function chanceTone(probability: number) {
  if (probability >= 70) return 'text-on-tertiary-container';
  if (probability >= 40) return 'text-secondary';
  return 'text-error';
}

function PlacesRow({ label, places }: { label: string; places: AdmissionPlaces }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-surface-container-low px-3 py-2 text-sm">
      <span className="min-w-0">
        <span className="block font-medium text-primary">{label}</span>
        <span className="block text-xs text-on-surface-variant">
          {tr('Passing score {p0} → C = {p1}', { p0: places.passingScore, p1: places.estimatedCutoff })}
        </span>
      </span>
      <strong className={`shrink-0 text-lg ${chanceTone(places.probability)}`}>{places.probability}%</strong>
    </div>
  );
}

function ProgramCard({ program }: { program: AdmissionProgramResult }) {
  const hasChance = isPercent(program.estimatedProbability);
  const history = program.historicalAdmissionScore && Number.isInteger(program.historicalAdmissionScore.year)
    && program.historicalAdmissionScore.score >= 0 ? program.historicalAdmissionScore : undefined;
  return (
    <article className="card p-5">
      <div className="flex items-start gap-2">
        <p className="flex-1 text-sm font-semibold text-primary">{program.profession}</p>
        {program.majorId && <span className="shrink-0 rounded-full bg-surface-container-low px-2 py-0.5 text-[10px] font-semibold text-on-surface-variant">{program.majorId}</span>}
      </div>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
        <Icon name="account_balance" className="!text-[17px]" />{tr(program.university)}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
        {program.studyForm && <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-on-surface-variant">{tr(program.studyForm === 'part-time' ? 'Part-time' : 'Full-time')}</span>}
        {program.popular && <span className="rounded-full bg-secondary-fixed px-2 py-0.5 font-semibold text-secondary">{tr('Popular +{p0}', { p0: program.riskMargin ?? 5 })}</span>}
      </div>
      {hasChance && (
        <p className={`mt-4 text-2xl font-bold ${chanceTone(program.estimatedProbability!)}`}>
          {program.estimatedProbability}% <span className="text-sm font-medium text-secondary">{tr('estimated chance')}</span>
        </p>
      )}
      {(program.statePlaces || program.paidPlaces) ? (
        <div className="mt-3 space-y-2">
          {program.statePlaces && <PlacesRow label={tr('State-funded places')} places={program.statePlaces} />}
          {program.paidPlaces && <PlacesRow label={tr('Paid places')} places={program.paidPlaces} />}
        </div>
      ) : history ? (
        <p className="mt-3 rounded-lg bg-surface-container-low p-3 text-sm text-on-surface-variant">
          {tr('Historical admission score ({p0}):', { p0: history.year })} <strong className="text-primary">{history.score}</strong>
        </p>
      ) : !hasChance && (
        <p className="mt-3 text-sm text-on-surface-variant">{tr('No admission score information is available.')}</p>
      )}
    </article>
  );
}
