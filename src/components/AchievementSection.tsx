import { Fragment, useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';

import { errorMessage } from '../api';
import { createAchievement, deleteAchievement, listAchievements, updateAchievement } from '../achievementApi';
import { useT } from '../i18n';
import type {
  Achievement,
  AchievementInput,
  AchievementLevel,
  AchievementResult,
  AchievementType,
} from '../data/experienceTypes';
import ProfileSection from './ProfileSection';
import { Icon } from './ui';

interface AchievementFormValues {
  type: AchievementType;
  title: string;
  issuer: string;
  level: AchievementLevel | '';
  result: AchievementResult | '';
  year: string;
  description: string;
  credentialUrl: string;
  graduationScore: string;
  admissionScore: string;
}

type ErrorField = 'title' | 'issuer' | 'year' | 'credentialUrl' | 'graduationScore' | 'admissionScore' | 'examScores';
type FormErrors = Partial<Record<ErrorField, string>>;
const achievementTypes: AchievementType[] = ['OLYMPIAD', 'COMPETITION', 'CERTIFICATE', 'EXAM_SCORE'];
const levels: AchievementLevel[] = ['School', 'City/Regional', 'National', 'International'];
const results: AchievementResult[] = ['1st place', '2nd place', '3rd place', 'Finalist', 'Participant', 'Other'];

function initialValues(achievement?: Achievement): AchievementFormValues {
  return {
    type: achievement?.type ?? 'OLYMPIAD',
    title: achievement?.title ?? '',
    issuer: achievement?.issuer ?? '',
    level: achievement?.level ?? '',
    result: achievement?.result ?? '',
    year: achievement ? String(achievement.year) : '',
    description: achievement?.description ?? '',
    credentialUrl: achievement?.credentialUrl ?? '',
    graduationScore: achievement?.graduationScore == null ? '' : String(achievement.graduationScore),
    admissionScore: achievement?.admissionScore == null ? '' : String(achievement.admissionScore),
  };
}

function validCredentialUrl(value: string) {
  if (!value.trim()) return true;
  try {
    const url = new URL(value.trim());
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname);
  } catch {
    return false;
  }
}

function validate(values: AchievementFormValues): FormErrors {
  const errors: FormErrors = {};
  if (values.type !== 'EXAM_SCORE' && !values.title.trim()) {
    errors.title = values.type === 'CERTIFICATE' ? 'Enter a certificate name.' : 'Enter a title.';
  }
  if (values.type === 'CERTIFICATE' && !values.issuer.trim()) errors.issuer = 'Enter an issuing organization.';
  if (!values.year) {
    errors.year = 'Choose a year.';
  } else if (Number(values.year) > new Date().getFullYear()) {
    errors.year = 'Year cannot be in the future.';
  }
  if (values.type === 'CERTIFICATE' && !validCredentialUrl(values.credentialUrl)) {
    errors.credentialUrl = 'Enter a valid http or https URL.';
  }
  if (values.type === 'EXAM_SCORE') {
    const graduationEntered = values.graduationScore.trim() !== '';
    const admissionEntered = values.admissionScore.trim() !== '';
    if (!graduationEntered && !admissionEntered) errors.examScores = 'Enter at least one exam score.';
    if (graduationEntered) {
      const score = Number(values.graduationScore);
      if (Number.isNaN(score)) errors.graduationScore = 'Enter a valid number.';
      else if (score < 0) errors.graduationScore = 'Score cannot be negative.';
      else if (score > 300) errors.graduationScore = 'Graduation score cannot exceed 300.';
    }
    if (admissionEntered) {
      const score = Number(values.admissionScore);
      if (Number.isNaN(score)) errors.admissionScore = 'Enter a valid number.';
      else if (score < 0) errors.admissionScore = 'Score cannot be negative.';
      else if (score > 400) errors.admissionScore = 'Admission score cannot exceed 400.';
    }
  }
  return errors;
}

function sortedAchievements(achievements: Achievement[]) {
  return [...achievements].sort((a, b) => b.year - a.year);
}

function medalResult(result: AchievementResult | null) {
  return result === '1st place' || result === '2nd place' || result === '3rd place';
}

function AchievementItem({
  achievement,
  canEdit,
  onEdit,
  t,
}: {
  achievement: Achievement;
  canEdit: boolean;
  onEdit: () => void;
  t: (key: string, fallback?: string) => string;
}) {
  const isCertificate = achievement.type === 'CERTIFICATE';
  const placement = medalResult(achievement.result);
  const resultLabel = achievement.result
    ? t(`achievement.result.${achievement.result}`, achievement.result)
    : '';
  const levelLabel = achievement.level
    ? t(`achievement.level.${achievement.level}`, achievement.level)
    : '';

  return (
    <article className="group relative rounded-xl border border-outline-variant/50 p-4 transition hover:border-secondary/40">
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('achievement.editItem', 'Edit achievement')}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant opacity-100 transition hover:bg-surface-container-low hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <Icon name="edit" className="!text-[18px]" />
        </button>
      )}
      <div className={canEdit ? 'pr-8' : ''}>
        <h4 className="font-semibold text-primary">{achievement.title}</h4>
        {isCertificate ? (
          <>
            {achievement.issuer && <p className="mt-0.5 text-sm text-on-surface-variant">{achievement.issuer}</p>}
            <p className="mt-1 text-xs text-on-surface-variant">{achievement.year}</p>
            {achievement.credentialUrl && (
              <a
                href={achievement.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-secondary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
              >
                {t('achievement.showCredential', 'Show credential')}
                <Icon name="open_in_new" className="!text-[15px]" />
              </a>
            )}
          </>
        ) : (
          <>
            {(levelLabel || resultLabel) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {levelLabel && <span className="text-xs text-on-surface-variant">{levelLabel}</span>}
                {levelLabel && resultLabel && <span aria-hidden="true" className="text-xs text-outline">·</span>}
                {resultLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary-fixed/70 px-2 py-0.5 text-xs font-medium text-secondary">
                    {placement && <Icon name="emoji_events" className="!text-[14px]" />}
                    {resultLabel}
                  </span>
                )}
              </div>
            )}
            <p className="mt-1 text-xs text-on-surface-variant">{achievement.year}</p>
            {achievement.description && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-on-surface-variant">{achievement.description}</p>
            )}
          </>
        )}
      </div>
    </article>
  );
}

function ExamScoreSummary({
  achievement,
  canEdit,
  onEdit,
  t,
}: {
  achievement: Achievement;
  canEdit: boolean;
  onEdit: () => void;
  t: (key: string, fallback?: string) => string;
}) {
  const parts: { key: string; content: React.ReactNode }[] = [];
  if (achievement.graduationScore != null) {
    parts.push({ key: 'graduation', content: <span>{t('achievement.graduation', 'Graduation')} {achievement.graduationScore}/300</span> });
  }
  if (achievement.admissionScore != null) {
    parts.push({ key: 'admission', content: <span>{t('achievement.admission', 'Admission')} {achievement.admissionScore}/400</span> });
  }
  if (achievement.graduationScore != null && achievement.admissionScore != null) {
    const total = Number((achievement.graduationScore + achievement.admissionScore).toFixed(2));
    parts.push({ key: 'total', content: <span>{t('achievement.total', 'Total')} <strong className="font-bold text-primary">{total}/700</strong></span> });
  }
  parts.push({ key: 'year', content: <span>{achievement.year}</span> });

  return (
    <div className="group relative">
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('achievement.editExamScore', 'Edit exam score')}
          className="absolute right-0 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant opacity-100 transition hover:bg-surface-container-low hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <Icon name="edit" className="!text-[17px]" />
        </button>
      )}
      <div className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-1 text-xs text-on-surface-variant ${canEdit ? 'pr-8' : ''}`}>
        <span className="shrink-0">{t('achievement.examScore', 'Exam score:')}</span>
        {parts.map(({ key, content }, index) => (
          <Fragment key={key}>
            {index > 0 && <span aria-hidden="true">·</span>}
            {content}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

function AchievementFormDialog({
  achievement,
  existingExamScore,
  onClose,
  onSave,
  onDelete,
  onEditExamScore,
  restoreFocusRef,
  t,
}: {
  achievement?: Achievement;
  existingExamScore?: Achievement;
  onClose: () => void;
  onSave: (input: AchievementInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  onEditExamScore: (achievement: Achievement) => void;
  restoreFocusRef: RefObject<HTMLButtonElement>;
  t: (key: string, fallback?: string) => string;
}) {
  const [values, setValues] = useState(() => initialValues(achievement));
  const [touched, setTouched] = useState<Partial<Record<ErrorField, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const dialogRef = useRef<HTMLElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const errors = validate(values);
  const isValid = Object.keys(errors).length === 0;
  const years = Array.from({ length: 101 }, (_, index) => new Date().getFullYear() - index);
  const certificate = values.type === 'CERTIFICATE';
  const examScore = values.type === 'EXAM_SCORE';
  const graduationScore = values.graduationScore.trim() === '' ? null : Number(values.graduationScore);
  const admissionScore = values.admissionScore.trim() === '' ? null : Number(values.admissionScore);
  const totalScore = graduationScore != null || admissionScore != null
    ? Number(((graduationScore ?? 0) + (admissionScore ?? 0)).toFixed(2))
    : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = restoreFocusRef.current;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    dialog?.querySelector<HTMLElement>('input:not([type="checkbox"])')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeHandler.current();
        return;
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>(focusableSelector)];
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (trigger?.isConnected) trigger.focus();
      else previouslyFocused?.focus();
    };
  }, [restoreFocusRef]);

  const showError = (field: ErrorField) => Boolean(errors[field] && touched[field]);
  const touch = (field: ErrorField) => setTouched((current) => ({ ...current, [field]: true }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({
      title: true,
      issuer: true,
      year: true,
      credentialUrl: true,
      graduationScore: true,
      admissionScore: true,
      examScores: true,
    });
    if (!isValid) return;
    setSaving(true);
    setFormError('');
    try {
      await onSave({
        type: values.type,
        title: examScore ? 'Exam score' : values.title.trim(),
        issuer: certificate ? values.issuer.trim() : null,
        level: certificate || examScore ? null : values.level || null,
        result: certificate || examScore ? null : values.result || null,
        year: Number(values.year),
        description: certificate || examScore ? null : values.description.trim() || null,
        credentialUrl: certificate ? values.credentialUrl.trim() || null : null,
        graduationScore: examScore ? graduationScore : null,
        admissionScore: examScore ? admissionScore : null,
      });
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('achievement.saveError', 'Unable to save this achievement. Please try again.')));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !window.confirm(t('achievement.deleteConfirmation', 'Delete this achievement? This cannot be undone.'))) return;
    setDeleting(true);
    setFormError('');
    try {
      await onDelete();
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('achievement.deleteError', 'Unable to delete this achievement. Please try again.')));
    } finally {
      setDeleting(false);
    }
  };

  const titleId = 'achievement-dialog-title';
  const fieldError = (field: ErrorField) => showError(field) && (
    <p id={`achievement-${field}-error`} className="mt-1 text-xs text-error">{errors[field]}</p>
  );
  const typeNames: Record<AchievementType, string> = {
    OLYMPIAD: t('achievement.type.olympiad', 'Olympiad'),
    COMPETITION: t('achievement.type.competition', 'Competition'),
    CERTIFICATE: t('achievement.type.certificate', 'Certificate'),
    EXAM_SCORE: t('achievement.type.examScore', 'Exam score'),
  };
  const modalTitle = achievement?.type === 'EXAM_SCORE'
    ? t('achievement.editExamScoreTitle', 'Edit exam score')
    : achievement
      ? t('achievement.editTitle', 'Edit achievement')
      : t('achievement.addTitle', 'Add achievement');

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-primary/50 sm:items-center sm:p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeHandler.current();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-float sm:max-h-[calc(100dvh-2rem)] sm:max-w-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-headline text-2xl font-semibold text-primary">{modalTitle}</h2>
          <button
            type="button"
            onClick={() => closeHandler.current()}
            aria-label={t('achievement.closeDialog', 'Close dialog')}
            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Icon name="close" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
          <div role="group" aria-label={t('achievement.chooseType', 'Achievement type')} className="flex flex-wrap gap-2">
            {achievementTypes.map((type) => (
              <button
                key={type}
                type="button"
                aria-pressed={values.type === type}
                disabled={Boolean(achievement)}
                onClick={() => {
                  if (type === 'EXAM_SCORE' && existingExamScore) {
                    onEditExamScore(existingExamScore);
                    return;
                  }
                  setValues((current) => ({ ...current, type }));
                }}
                className={`rounded-full border px-3.5 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary disabled:cursor-not-allowed ${
                  values.type === type
                    ? 'border-secondary bg-secondary-fixed text-secondary'
                    : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                }`}
              >
                {typeNames[type]}
              </button>
            ))}
          </div>

          {!examScore && (
            <div>
              <label htmlFor="achievement-title" className="block text-sm font-semibold text-primary">
                {certificate ? t('achievement.name', 'Name') : t('achievement.title', 'Title')}
              </label>
              <input
                id="achievement-title"
                required
                maxLength={100}
                placeholder={certificate ? t('achievement.certificatePlaceholder', 'Certificate name') : t('achievement.titlePlaceholder', 'National Math Olympiad')}
                value={values.title}
                onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
                onBlur={() => touch('title')}
                aria-invalid={showError('title')}
                aria-describedby={showError('title') ? 'achievement-title-error' : undefined}
                className="input mt-1.5"
              />
              {fieldError('title')}
            </div>
          )}

          {certificate ? (
            <>
              <div>
                <label htmlFor="achievement-issuer" className="block text-sm font-semibold text-primary">{t('achievement.issuingOrganization', 'Issuing organization')}</label>
                <input
                  id="achievement-issuer"
                  required
                  maxLength={100}
                  value={values.issuer}
                  onChange={(event) => setValues((current) => ({ ...current, issuer: event.target.value }))}
                  onBlur={() => touch('issuer')}
                  aria-invalid={showError('issuer')}
                  aria-describedby={showError('issuer') ? 'achievement-issuer-error' : undefined}
                  className="input mt-1.5"
                />
                {fieldError('issuer')}
              </div>
              <div>
                <label htmlFor="achievement-credential-url" className="block text-sm font-semibold text-primary">{t('achievement.credentialLink', 'Credential link')}</label>
                <input
                  id="achievement-credential-url"
                  type="url"
                  value={values.credentialUrl}
                  onChange={(event) => setValues((current) => ({ ...current, credentialUrl: event.target.value }))}
                  onBlur={() => touch('credentialUrl')}
                  aria-invalid={showError('credentialUrl')}
                  aria-describedby={showError('credentialUrl') ? 'achievement-credentialUrl-error' : undefined}
                  className="input mt-1.5"
                />
                {fieldError('credentialUrl')}
              </div>
            </>
          ) : examScore ? (
            <div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="achievement-graduation-score" className="block text-sm font-semibold text-primary">
                    {t('achievement.graduationScore', 'Graduation exam score')}
                  </label>
                  <input
                    id="achievement-graduation-score"
                    type="number"
                    min="0"
                    max="300"
                    step="any"
                    inputMode="decimal"
                    value={values.graduationScore}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, graduationScore: event.target.value }));
                      touch('graduationScore');
                      touch('examScores');
                    }}
                    onBlur={() => {
                      touch('graduationScore');
                      touch('examScores');
                    }}
                    aria-invalid={showError('graduationScore')}
                    aria-describedby={showError('graduationScore') ? 'achievement-graduationScore-error' : undefined}
                    className="input mt-1.5"
                  />
                  {fieldError('graduationScore')}
                </div>
                <div>
                  <label htmlFor="achievement-admission-score" className="block text-sm font-semibold text-primary">
                    {t('achievement.admissionScore', 'Admission exam score')}
                  </label>
                  <input
                    id="achievement-admission-score"
                    type="number"
                    min="0"
                    max="400"
                    step="any"
                    inputMode="decimal"
                    value={values.admissionScore}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, admissionScore: event.target.value }));
                      touch('admissionScore');
                      touch('examScores');
                    }}
                    onBlur={() => {
                      touch('admissionScore');
                      touch('examScores');
                    }}
                    aria-invalid={showError('admissionScore')}
                    aria-describedby={showError('admissionScore') ? 'achievement-admissionScore-error' : undefined}
                    className="input mt-1.5"
                  />
                  {fieldError('admissionScore')}
                </div>
              </div>
              {fieldError('examScores')}
              <div className="mt-3 flex items-center justify-between rounded-lg bg-surface-container-low px-3.5 py-2.5 text-sm">
                <span className="font-medium text-on-surface-variant">{t('achievement.total', 'Total')}</span>
                <output aria-live="polite" className="font-semibold text-primary">{totalScore ?? '—'}/700</output>
              </div>
            </div>
          ) : (
            <>
              <div>
                <p className="text-sm font-semibold text-primary">{t('achievement.level', 'Level')}</p>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t('achievement.level', 'Level')}>
                  {levels.map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={values.level === level}
                      onClick={() => setValues((current) => ({ ...current, level: current.level === level ? '' : level }))}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
                        values.level === level
                          ? 'border-secondary bg-secondary-fixed text-secondary'
                          : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                      }`}
                    >
                      {t(`achievement.level.${level}`, level)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm font-semibold text-primary">{t('achievement.result', 'Result')}</p>
                <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t('achievement.result', 'Result')}>
                  {results.map((result) => (
                    <button
                      key={result}
                      type="button"
                      aria-pressed={values.result === result}
                      onClick={() => setValues((current) => ({ ...current, result: current.result === result ? '' : result }))}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
                        values.result === result
                          ? 'border-secondary bg-secondary-fixed text-secondary'
                          : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-low'
                      }`}
                    >
                      {t(`achievement.result.${result}`, result)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label htmlFor="achievement-year" className="block text-sm font-semibold text-primary">{t('achievement.year', 'Year')}</label>
            <select
              id="achievement-year"
              required
              value={values.year}
              onChange={(event) => {
                setValues((current) => ({ ...current, year: event.target.value }));
                touch('year');
              }}
              onBlur={() => touch('year')}
              aria-invalid={showError('year')}
              aria-describedby={showError('year') ? 'achievement-year-error' : undefined}
              className="input mt-1.5"
            >
              <option value="">{t('achievement.selectYear', 'Select year')}</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            {fieldError('year')}
          </div>

          {!certificate && !examScore && (
            <div>
              <div className="flex items-center justify-between gap-3">
                <label htmlFor="achievement-description" className="text-sm font-semibold text-primary">{t('achievement.description', 'Description')}</label>
                <span className="text-xs text-on-surface-variant">{values.description.length}/200</span>
              </div>
              <textarea
                id="achievement-description"
                maxLength={200}
                rows={3}
                value={values.description}
                onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
                className="input mt-1.5 resize-y"
              />
            </div>
          )}

          {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
            <div>
              {achievement && onDelete && (
                <button type="button" onClick={() => void handleDelete()} disabled={saving || deleting} className="btn-ghost !px-3 text-error">
                  {deleting ? t('achievement.deleting', 'Deleting…') : t('achievement.delete', 'Delete')}
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => closeHandler.current()} className="btn-outline">
                {t('achievement.cancel', 'Cancel')}
              </button>
              <button type="submit" disabled={!isValid || saving || deleting} className="btn-primary">
                {saving ? t('achievement.saving', 'Saving…') : t('achievement.save', 'Save')}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function AchievementSection({ ownerId, canEdit }: { ownerId: string; canEdit: boolean }) {
  const t = useT();
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeAchievement, setActiveAchievement] = useState<Achievement | null | undefined>();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await listAchievements(ownerId, { signal, includeProfileId: !canEdit });
      if (signal?.aborted) return;
      setAchievements(sortedAchievements(result));
    } catch (reason) {
      if (!signal?.aborted) setLoadError(errorMessage(reason, t('achievement.loadError', 'Unable to load achievements. Please try again.')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [ownerId, canEdit, t]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const save = async (input: AchievementInput) => {
    if (!canEdit) throw new Error(t('achievement.ownerOnly', 'Only the profile owner can edit achievements.'));
    const existingExamScore = input.type === 'EXAM_SCORE'
      ? achievements.find((item) => item.type === 'EXAM_SCORE')
      : undefined;
    const target = activeAchievement ?? existingExamScore;
    const result = target
      ? await updateAchievement(ownerId, target.id, input)
      : await createAchievement(ownerId, input);
    setAchievements((current) => sortedAchievements([...current.filter((item) => item.id !== result.id), result]));
  };

  const remove = async () => {
    if (!canEdit || !activeAchievement) throw new Error(t('achievement.ownerOnly', 'Only the profile owner can edit achievements.'));
    await deleteAchievement(ownerId, activeAchievement.id);
    setAchievements((current) => current.filter((item) => item.id !== activeAchievement.id));
  };

  const groups: { type: AchievementType; title: string }[] = [
    { type: 'OLYMPIAD', title: t('achievement.olympiads', 'Olympiads') },
    { type: 'COMPETITION', title: t('achievement.competitions', 'Competitions') },
    { type: 'CERTIFICATE', title: t('achievement.certificates', 'Certificates') },
  ];
  const examScoreAchievement = achievements.find((item) => item.type === 'EXAM_SCORE');
  const content = loading ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="status" className="text-sm text-on-surface-variant">{t('achievement.loading', 'Loading achievements…')}</p>
    </div>
  ) : loadError ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="alert" className="text-sm text-on-surface-variant">{loadError}</p>
      <button type="button" onClick={() => void load()} className="mt-2 text-sm font-semibold text-secondary hover:underline">
        {t('achievement.retry', 'Try again')}
      </button>
    </div>
  ) : achievements.length > 0 ? (
    <div className="mt-4 space-y-5">
      {examScoreAchievement && (
        <ExamScoreSummary
          achievement={examScoreAchievement}
          canEdit={canEdit}
          onEdit={() => setActiveAchievement(examScoreAchievement)}
          t={t}
        />
      )}
      {groups.map(({ type, title }) => {
        const groupItems = achievements.filter((achievement) => achievement.type === type);
        if (!groupItems.length) return null;
        return (
          <section key={type} className="space-y-3">
            <h3 className="text-sm font-semibold text-on-surface-variant">{title}</h3>
            {groupItems.map((achievement) => (
              <AchievementItem
                key={achievement.id}
                achievement={achievement}
                canEdit={canEdit}
                onEdit={() => setActiveAchievement(achievement)}
                t={t}
              />
            ))}
          </section>
        );
      })}
    </div>
  ) : null;

  return (
    <>
      <ProfileSection
        title={t('achievement.sectionTitle', 'Achievements')}
        emptyText={t('achievement.emptyState', 'No achievements added yet.')}
        addLabel={t('achievement.addButton', 'Add achievement')}
        onAddClick={canEdit ? () => setActiveAchievement(null) : undefined}
        addButtonRef={addButtonRef}
        showAdd={canEdit}
      >
        {content}
      </ProfileSection>
      {activeAchievement !== undefined && (
        <AchievementFormDialog
          key={activeAchievement?.id ?? 'new-achievement'}
          achievement={activeAchievement ?? undefined}
          existingExamScore={examScoreAchievement}
          onClose={() => setActiveAchievement(undefined)}
          onSave={save}
          onDelete={activeAchievement ? remove : undefined}
          onEditExamScore={(achievement) => setActiveAchievement(achievement)}
          restoreFocusRef={addButtonRef}
          t={t}
        />
      )}
    </>
  );
}
