import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';

import { errorMessage } from '../api';
import { deleteExperience, listExperiences, createExperience, updateExperience } from '../experienceApi';
import { useT } from '../i18n';
import type { EmploymentType, Experience, ExperienceInput } from '../data/experienceTypes';
import ProfileSection from './ProfileSection';
import { Icon } from './ui';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const monthAbbreviations = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const employmentTypes: EmploymentType[] = ['Full-time', 'Part-time', 'Internship', 'Freelance'];

interface ExperienceFormValues {
  title: string;
  company: string;
  employmentType: EmploymentType | '';
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
  isCurrent: boolean;
  description: string;
}

type ErrorField = 'title' | 'company' | 'startDate' | 'endDate';
type FormErrors = Partial<Record<ErrorField, string>>;

function initialValues(experience?: Experience): ExperienceFormValues {
  return {
    title: experience?.title ?? '',
    company: experience?.company ?? '',
    employmentType: experience?.employmentType ?? '',
    startMonth: experience ? String(experience.startMonth) : '',
    startYear: experience ? String(experience.startYear) : '',
    endMonth: experience?.endMonth == null ? '' : String(experience.endMonth),
    endYear: experience?.endYear == null ? '' : String(experience.endYear),
    isCurrent: experience?.isCurrent ?? false,
    description: experience?.description ?? '',
  };
}

function dateNumber(year: string, month: string) {
  return Number(year) * 12 + Number(month);
}

function validate(values: ExperienceFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.title.trim()) errors.title = 'Enter a job title.';
  if (!values.company.trim()) errors.company = 'Enter a company or organization.';

  const hasStartDate = Boolean(values.startMonth && values.startYear);
  if (!hasStartDate) {
    errors.startDate = 'Choose a start month and year.';
  } else {
    const now = new Date();
    if (dateNumber(values.startYear, values.startMonth) > dateNumber(String(now.getFullYear()), String(now.getMonth() + 1))) {
      errors.startDate = 'Start date cannot be in the future.';
    }
  }

  if (!values.isCurrent) {
    if (!values.endMonth || !values.endYear) {
      errors.endDate = 'Choose an end month and year.';
    } else if (hasStartDate && dateNumber(values.endYear, values.endMonth) < dateNumber(values.startYear, values.startMonth)) {
      errors.endDate = 'End date cannot be before start date.';
    }
  }
  return errors;
}

function sortedExperiences(experiences: Experience[]) {
  return [...experiences].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return (b.startYear * 12 + b.startMonth) - (a.startYear * 12 + a.startMonth);
  });
}

function formatExperienceDate(month: number, year: number) {
  return `${monthAbbreviations[month - 1]} ${year}`;
}

function ExperienceItem({
  experience,
  canEdit,
  onEdit,
  t,
}: {
  experience: Experience;
  canEdit: boolean;
  onEdit: () => void;
  t: (key: string, fallback?: string) => string;
}) {
  const [expanded, setExpanded] = useState(false);
  const endDate = experience.isCurrent || experience.endMonth == null || experience.endYear == null
    ? t('experience.present', 'Present')
    : formatExperienceDate(experience.endMonth, experience.endYear);

  return (
    <article className="group relative rounded-xl border border-outline-variant/50 p-4 transition hover:border-secondary/40">
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('experience.editItem', 'Edit experience')}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant opacity-100 transition hover:bg-surface-container-low hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <Icon name="edit" className="!text-[18px]" />
        </button>
      )}
      <div className={canEdit ? 'pr-8' : ''}>
        <h3 className="font-semibold text-primary">{experience.title}</h3>
        <p className="mt-0.5 text-sm text-on-surface-variant">
          {experience.company}{experience.employmentType ? ` · ${experience.employmentType}` : ''}
        </p>
        <p className="mt-1 text-xs text-on-surface-variant">
          {formatExperienceDate(experience.startMonth, experience.startYear)} – {endDate}
        </p>
        {experience.description && (
          <div className="mt-2">
            <p className={`text-sm leading-relaxed text-on-surface-variant ${expanded ? '' : 'line-clamp-3'}`}>
              {experience.description}
            </p>
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className="mt-1 text-sm font-semibold text-secondary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
            >
              {expanded ? t('experience.showLess', 'Show less') : t('experience.showMore', 'Show more')}
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function ExperienceFormDialog({
  experience,
  onClose,
  onSave,
  onDelete,
  restoreFocusRef,
  t,
}: {
  experience?: Experience;
  onClose: () => void;
  onSave: (input: ExperienceInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  restoreFocusRef: RefObject<HTMLButtonElement>;
  t: (key: string, fallback?: string) => string;
}) {
  const [values, setValues] = useState(() => initialValues(experience));
  const [touched, setTouched] = useState<Partial<Record<ErrorField, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const dialogRef = useRef<HTMLElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const errors = validate(values);
  const isValid = Object.keys(errors).length === 0;
  const years = Array.from({ length: 101 }, (_, index) => new Date().getFullYear() + 10 - index);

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
    setTouched({ title: true, company: true, startDate: true, endDate: true });
    if (!isValid) return;
    setSaving(true);
    setFormError('');
    try {
      await onSave({
        title: values.title.trim(),
        company: values.company.trim(),
        employmentType: values.employmentType || null,
        startMonth: Number(values.startMonth),
        startYear: Number(values.startYear),
        endMonth: values.isCurrent ? null : Number(values.endMonth),
        endYear: values.isCurrent ? null : Number(values.endYear),
        isCurrent: values.isCurrent,
        description: values.description.trim(),
      });
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('experience.saveError', 'Unable to save this experience. Please try again.')));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !window.confirm(t('experience.deleteConfirmation', 'Delete this experience? This cannot be undone.'))) return;
    setDeleting(true);
    setFormError('');
    try {
      await onDelete();
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('experience.deleteError', 'Unable to delete this experience. Please try again.')));
    } finally {
      setDeleting(false);
    }
  };

  const titleId = 'experience-dialog-title';
  const fieldError = (field: ErrorField) => showError(field) && (
    <p id={`experience-${field}-error`} className="mt-1 text-xs text-error">{errors[field]}</p>
  );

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
          <h2 id={titleId} className="font-headline text-2xl font-semibold text-primary">
            {experience ? t('experience.editTitle', 'Edit experience') : t('experience.addTitle', 'Add experience')}
          </h2>
          <button
            type="button"
            onClick={() => closeHandler.current()}
            aria-label={t('experience.closeDialog', 'Close dialog')}
            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Icon name="close" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
          <div>
            <label htmlFor="experience-title" className="block text-sm font-semibold text-primary">{t('experience.jobTitle', 'Job title')}</label>
            <input
              id="experience-title"
              required
              maxLength={100}
              value={values.title}
              onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))}
              onBlur={() => touch('title')}
              aria-invalid={showError('title')}
              aria-describedby={showError('title') ? 'experience-title-error' : undefined}
              className="input mt-1.5"
            />
            {fieldError('title')}
          </div>

          <div>
            <label htmlFor="experience-company" className="block text-sm font-semibold text-primary">{t('experience.company', 'Company / Organization')}</label>
            <input
              id="experience-company"
              required
              maxLength={100}
              value={values.company}
              onChange={(event) => setValues((current) => ({ ...current, company: event.target.value }))}
              onBlur={() => touch('company')}
              aria-invalid={showError('company')}
              aria-describedby={showError('company') ? 'experience-company-error' : undefined}
              className="input mt-1.5"
            />
            {fieldError('company')}
          </div>

          <div>
            <label htmlFor="experience-employment-type" className="block text-sm font-semibold text-primary">{t('experience.employmentType', 'Employment type')}</label>
            <select
              id="experience-employment-type"
              value={values.employmentType}
              onChange={(event) => setValues((current) => ({ ...current, employmentType: event.target.value as EmploymentType | '' }))}
              className="input mt-1.5"
            >
              <option value="">{t('experience.selectEmploymentType', 'Select employment type')}</option>
              {employmentTypes.map((employmentType) => <option key={employmentType} value={employmentType}>{employmentType}</option>)}
            </select>
          </div>

          <div>
            <p className="text-sm font-semibold text-primary">{t('experience.startDate', 'Start date')}</p>
            <div className="mt-1.5 grid grid-cols-2 gap-3">
              <label className="text-xs font-medium text-on-surface-variant">
                {t('experience.month', 'Month')}
                <select
                  required
                  value={values.startMonth}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, startMonth: event.target.value }));
                    touch('startDate');
                  }}
                  onBlur={() => touch('startDate')}
                  aria-label={t('experience.startMonth', 'Start month')}
                  aria-invalid={showError('startDate')}
                  aria-describedby={showError('startDate') ? 'experience-startDate-error' : undefined}
                  className="input mt-1 block"
                >
                  <option value="">{t('experience.selectMonth', 'Select month')}</option>
                  {months.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
                </select>
              </label>
              <label className="text-xs font-medium text-on-surface-variant">
                {t('experience.year', 'Year')}
                <select
                  required
                  value={values.startYear}
                  onChange={(event) => {
                    setValues((current) => ({ ...current, startYear: event.target.value }));
                    touch('startDate');
                  }}
                  onBlur={() => touch('startDate')}
                  aria-label={t('experience.startYear', 'Start year')}
                  aria-invalid={showError('startDate')}
                  aria-describedby={showError('startDate') ? 'experience-startDate-error' : undefined}
                  className="input mt-1 block"
                >
                  <option value="">{t('experience.selectYear', 'Select year')}</option>
                  {years.map((year) => <option key={year} value={year}>{year}</option>)}
                </select>
              </label>
            </div>
            {fieldError('startDate')}
          </div>

          <label className="flex items-center gap-2 text-sm text-primary">
            <input
              type="checkbox"
              checked={values.isCurrent}
              onChange={(event) => setValues((current) => ({
                ...current,
                isCurrent: event.target.checked,
                ...(event.target.checked ? { endMonth: '', endYear: '' } : {}),
              }))}
              className="h-4 w-4 accent-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
            />
            {t('experience.currentlyWorkHere', 'I currently work here')}
          </label>

          {!values.isCurrent && (
            <div>
              <p className="text-sm font-semibold text-primary">{t('experience.endDate', 'End date')}</p>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                <label className="text-xs font-medium text-on-surface-variant">
                  {t('experience.month', 'Month')}
                  <select
                    required
                    value={values.endMonth}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, endMonth: event.target.value }));
                      touch('endDate');
                    }}
                    onBlur={() => touch('endDate')}
                    aria-label={t('experience.endMonth', 'End month')}
                    aria-invalid={showError('endDate')}
                    aria-describedby={showError('endDate') ? 'experience-endDate-error' : undefined}
                    className="input mt-1 block"
                  >
                    <option value="">{t('experience.selectMonth', 'Select month')}</option>
                    {months.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}
                  </select>
                </label>
                <label className="text-xs font-medium text-on-surface-variant">
                  {t('experience.year', 'Year')}
                  <select
                    required
                    value={values.endYear}
                    onChange={(event) => {
                      setValues((current) => ({ ...current, endYear: event.target.value }));
                      touch('endDate');
                    }}
                    onBlur={() => touch('endDate')}
                    aria-label={t('experience.endYear', 'End year')}
                    aria-invalid={showError('endDate')}
                    aria-describedby={showError('endDate') ? 'experience-endDate-error' : undefined}
                    className="input mt-1 block"
                  >
                    <option value="">{t('experience.selectYear', 'Select year')}</option>
                    {years.map((year) => <option key={year} value={year}>{year}</option>)}
                  </select>
                </label>
              </div>
              {fieldError('endDate')}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="experience-description" className="text-sm font-semibold text-primary">{t('experience.description', 'Description')}</label>
              <span className="text-xs text-on-surface-variant">{values.description.length}/300</span>
            </div>
            <textarea
              id="experience-description"
              maxLength={300}
              rows={4}
              value={values.description}
              onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
              className="input mt-1.5 resize-y"
            />
          </div>

          {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
            <div>
              {experience && onDelete && (
                <button type="button" onClick={() => void handleDelete()} disabled={saving || deleting} className="btn-ghost !px-3 text-error">
                  {deleting ? t('experience.deleting', 'Deleting…') : t('experience.delete', 'Delete')}
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => closeHandler.current()} className="btn-outline">
                {t('experience.cancel', 'Cancel')}
              </button>
              <button type="submit" disabled={!isValid || saving || deleting} className="btn-primary">
                {saving ? t('experience.saving', 'Saving…') : t('experience.save', 'Save')}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function ExperienceSection({ ownerId, canEdit }: { ownerId: string; canEdit: boolean }) {
  const t = useT();
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeExperience, setActiveExperience] = useState<Experience | null | undefined>();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await listExperiences(ownerId, { signal, includeProfileId: !canEdit });
      if (signal?.aborted) return;
      setExperiences(sortedExperiences(result));
    } catch (reason) {
      if (!signal?.aborted) setLoadError(errorMessage(reason, t('experience.loadError', 'Unable to load experience. Please try again.')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [ownerId, canEdit, t]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const save = async (input: ExperienceInput) => {
    if (!canEdit) throw new Error(t('experience.ownerOnly', 'Only the profile owner can edit experience.'));
    const result = activeExperience
      ? await updateExperience(ownerId, activeExperience.id, input)
      : await createExperience(ownerId, input);
    setExperiences((current) => sortedExperiences([...current.filter((item) => item.id !== result.id), result]));
  };

  const remove = async () => {
    if (!canEdit || !activeExperience) throw new Error(t('experience.ownerOnly', 'Only the profile owner can edit experience.'));
    await deleteExperience(ownerId, activeExperience.id);
    setExperiences((current) => current.filter((item) => item.id !== activeExperience.id));
  };

  const title = t('experience.sectionTitle', 'Experience');
  const emptyText = t('experience.emptyState', 'No experience added yet.');
  const content = loading ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="status" className="text-sm text-on-surface-variant">{t('experience.loading', 'Loading experience…')}</p>
    </div>
  ) : loadError ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="alert" className="text-sm text-on-surface-variant">{loadError}</p>
      <button type="button" onClick={() => void load()} className="mt-2 text-sm font-semibold text-secondary hover:underline">
        {t('experience.retry', 'Try again')}
      </button>
    </div>
  ) : experiences.length > 0 ? (
    <div className="mt-4 space-y-3">
      {experiences.map((experience) => (
        <ExperienceItem
          key={experience.id}
          experience={experience}
          canEdit={canEdit}
          onEdit={() => setActiveExperience(experience)}
          t={t}
        />
      ))}
    </div>
  ) : null;

  return (
    <>
      <ProfileSection
        title={title}
        emptyText={emptyText}
        addLabel={t('experience.addButton', 'Add experience')}
        onAddClick={canEdit ? () => setActiveExperience(null) : undefined}
        addButtonRef={addButtonRef}
        showAdd={canEdit}
      >
        {content}
      </ProfileSection>
      {activeExperience !== undefined && (
        <ExperienceFormDialog
          experience={activeExperience ?? undefined}
          onClose={() => setActiveExperience(undefined)}
          onSave={save}
          onDelete={activeExperience ? remove : undefined}
          restoreFocusRef={addButtonRef}
          t={t}
        />
      )}
    </>
  );
}
