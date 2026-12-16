import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';

import { errorMessage } from '../api';
import { createEducation, deleteEducation, listEducations, updateEducation } from '../educationApi';
import { useT } from '../i18n';
import type { Education, EducationDegree, EducationInput } from '../data/experienceTypes';
import ProfileSection from './ProfileSection';
import { Icon } from './ui';

interface EducationFormValues {
  school: string;
  degree: EducationDegree | '';
  fieldOfStudy: string;
  startYear: string;
  endYear: string;
  isCurrent: boolean;
}

type ErrorField = 'school' | 'startYear' | 'endYear';
type FormErrors = Partial<Record<ErrorField, string>>;
const degrees: EducationDegree[] = ['High school', "Bachelor's", "Master's", 'PhD', 'Other'];

function initialValues(education?: Education): EducationFormValues {
  return {
    school: education?.school ?? '',
    degree: education?.degree ?? '',
    fieldOfStudy: education?.fieldOfStudy ?? '',
    startYear: education ? String(education.startYear) : '',
    endYear: education?.endYear == null ? '' : String(education.endYear),
    isCurrent: education?.isCurrent ?? false,
  };
}

function validate(values: EducationFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.school.trim()) errors.school = 'Enter a school or university.';
  if (!values.startYear) {
    errors.startYear = 'Choose a start year.';
  } else if (Number(values.startYear) > new Date().getFullYear()) {
    errors.startYear = 'Start year cannot be in the future.';
  }
  if (!values.isCurrent) {
    if (!values.endYear) errors.endYear = 'Choose an end year.';
    else if (values.startYear && Number(values.endYear) < Number(values.startYear)) {
      errors.endYear = 'End year cannot be before start year.';
    }
  }
  return errors;
}

function sortedEducations(educations: Education[]) {
  return [...educations].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    const aYear = a.isCurrent ? a.startYear : a.endYear ?? a.startYear;
    const bYear = b.isCurrent ? b.startYear : b.endYear ?? b.startYear;
    return bYear - aYear;
  });
}

function EducationItem({
  education,
  canEdit,
  onEdit,
  t,
}: {
  education: Education;
  canEdit: boolean;
  onEdit: () => void;
  t: (key: string, fallback?: string) => string;
}) {
  const details = [education.degree, education.fieldOfStudy].filter(Boolean).join(' · ');
  const endYear = education.isCurrent || education.endYear == null
    ? t('education.present', 'Present')
    : education.endYear;

  return (
    <article className="group relative rounded-xl border border-outline-variant/50 p-4 transition hover:border-secondary/40">
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('education.editItem', 'Edit education')}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant opacity-100 transition hover:bg-surface-container-low hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <Icon name="edit" className="!text-[18px]" />
        </button>
      )}
      <div className={canEdit ? 'pr-8' : ''}>
        <h3 className="font-semibold text-primary">{education.school}</h3>
        {details && <p className="mt-0.5 text-sm text-on-surface-variant">{details}</p>}
        <p className="mt-1 text-xs text-on-surface-variant">{education.startYear} – {endYear}</p>
      </div>
    </article>
  );
}

function EducationFormDialog({
  education,
  onClose,
  onSave,
  onDelete,
  restoreFocusRef,
  t,
}: {
  education?: Education;
  onClose: () => void;
  onSave: (input: EducationInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  restoreFocusRef: RefObject<HTMLButtonElement>;
  t: (key: string, fallback?: string) => string;
}) {
  const [values, setValues] = useState(() => initialValues(education));
  const [touched, setTouched] = useState<Partial<Record<ErrorField, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const dialogRef = useRef<HTMLElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const errors = validate(values);
  const isValid = Object.keys(errors).length === 0;
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 131 }, (_, index) => currentYear + 30 - index);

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
    setTouched({ school: true, startYear: true, endYear: true });
    if (!isValid) return;
    setSaving(true);
    setFormError('');
    try {
      await onSave({
        school: values.school.trim(),
        degree: values.degree || null,
        fieldOfStudy: values.fieldOfStudy.trim(),
        startYear: Number(values.startYear),
        endYear: values.isCurrent ? null : Number(values.endYear),
        isCurrent: values.isCurrent,
      });
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('education.saveError', 'Unable to save this education. Please try again.')));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !window.confirm(t('education.deleteConfirmation', 'Delete this education entry? This cannot be undone.'))) return;
    setDeleting(true);
    setFormError('');
    try {
      await onDelete();
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('education.deleteError', 'Unable to delete this education. Please try again.')));
    } finally {
      setDeleting(false);
    }
  };

  const titleId = 'education-dialog-title';
  const fieldError = (field: ErrorField) => showError(field) && (
    <p id={`education-${field}-error`} className="mt-1 text-xs text-error">{errors[field]}</p>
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
            {education ? t('education.editTitle', 'Edit education') : t('education.addTitle', 'Add education')}
          </h2>
          <button
            type="button"
            onClick={() => closeHandler.current()}
            aria-label={t('education.closeDialog', 'Close dialog')}
            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Icon name="close" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
          <div>
            <label htmlFor="education-school" className="block text-sm font-semibold text-primary">{t('education.school', 'School / University')}</label>
            <input
              id="education-school"
              required
              maxLength={100}
              value={values.school}
              onChange={(event) => setValues((current) => ({ ...current, school: event.target.value }))}
              onBlur={() => touch('school')}
              aria-invalid={showError('school')}
              aria-describedby={showError('school') ? 'education-school-error' : undefined}
              className="input mt-1.5"
            />
            {fieldError('school')}
          </div>

          <div>
            <label htmlFor="education-degree" className="block text-sm font-semibold text-primary">{t('education.degree', 'Degree')}</label>
            <select
              id="education-degree"
              value={values.degree}
              onChange={(event) => setValues((current) => ({ ...current, degree: event.target.value as EducationDegree | '' }))}
              className="input mt-1.5"
            >
              <option value="">{t('education.selectDegree', 'Select degree')}</option>
              {degrees.map((degree) => <option key={degree} value={degree}>{degree}</option>)}
            </select>
          </div>

          <div>
            <label htmlFor="education-field" className="block text-sm font-semibold text-primary">{t('education.fieldOfStudy', 'Field of study')}</label>
            <input
              id="education-field"
              maxLength={100}
              value={values.fieldOfStudy}
              onChange={(event) => setValues((current) => ({ ...current, fieldOfStudy: event.target.value }))}
              className="input mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="education-start-year" className="block text-sm font-semibold text-primary">{t('education.startYear', 'Start year')}</label>
            <select
              id="education-start-year"
              required
              value={values.startYear}
              onChange={(event) => {
                setValues((current) => ({ ...current, startYear: event.target.value }));
                touch('startYear');
              }}
              onBlur={() => touch('startYear')}
              aria-invalid={showError('startYear')}
              aria-describedby={showError('startYear') ? 'education-startYear-error' : undefined}
              className="input mt-1.5"
            >
              <option value="">{t('education.selectYear', 'Select year')}</option>
              {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
            {fieldError('startYear')}
          </div>

          <label className="flex items-center gap-2 text-sm text-primary">
            <input
              type="checkbox"
              checked={values.isCurrent}
              onChange={(event) => setValues((current) => ({
                ...current,
                isCurrent: event.target.checked,
                ...(event.target.checked ? { endYear: '' } : {}),
              }))}
              className="h-4 w-4 accent-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
            />
            {t('education.currentlyStudyHere', 'I currently study here')}
          </label>

          {!values.isCurrent && (
            <div>
              <label htmlFor="education-end-year" className="block text-sm font-semibold text-primary">{t('education.endYear', 'End year')}</label>
              <select
                id="education-end-year"
                required
                value={values.endYear}
                onChange={(event) => {
                  setValues((current) => ({ ...current, endYear: event.target.value }));
                  touch('endYear');
                }}
                onBlur={() => touch('endYear')}
                aria-invalid={showError('endYear')}
                aria-describedby={showError('endYear') ? 'education-endYear-error' : undefined}
                className="input mt-1.5"
              >
                <option value="">{t('education.selectYear', 'Select year')}</option>
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
              {fieldError('endYear')}
            </div>
          )}

          {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
            <div>
              {education && onDelete && (
                <button type="button" onClick={() => void handleDelete()} disabled={saving || deleting} className="btn-ghost !px-3 text-error">
                  {deleting ? t('education.deleting', 'Deleting…') : t('education.delete', 'Delete')}
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => closeHandler.current()} className="btn-outline">
                {t('education.cancel', 'Cancel')}
              </button>
              <button type="submit" disabled={!isValid || saving || deleting} className="btn-primary">
                {saving ? t('education.saving', 'Saving…') : t('education.save', 'Save')}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function EducationSection({ ownerId, canEdit }: { ownerId: string; canEdit: boolean }) {
  const t = useT();
  const [educations, setEducations] = useState<Education[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeEducation, setActiveEducation] = useState<Education | null | undefined>();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await listEducations(ownerId, { signal, includeProfileId: !canEdit });
      if (signal?.aborted) return;
      setEducations(sortedEducations(result));
    } catch (reason) {
      if (!signal?.aborted) setLoadError(errorMessage(reason, t('education.loadError', 'Unable to load education. Please try again.')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [ownerId, canEdit, t]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const save = async (input: EducationInput) => {
    if (!canEdit) throw new Error(t('education.ownerOnly', 'Only the profile owner can edit education.'));
    const result = activeEducation
      ? await updateEducation(ownerId, activeEducation.id, input)
      : await createEducation(ownerId, input);
    setEducations((current) => sortedEducations([...current.filter((item) => item.id !== result.id), result]));
  };

  const remove = async () => {
    if (!canEdit || !activeEducation) throw new Error(t('education.ownerOnly', 'Only the profile owner can edit education.'));
    await deleteEducation(ownerId, activeEducation.id);
    setEducations((current) => current.filter((item) => item.id !== activeEducation.id));
  };

  const content = loading ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="status" className="text-sm text-on-surface-variant">{t('education.loading', 'Loading education…')}</p>
    </div>
  ) : loadError ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="alert" className="text-sm text-on-surface-variant">{loadError}</p>
      <button type="button" onClick={() => void load()} className="mt-2 text-sm font-semibold text-secondary hover:underline">
        {t('education.retry', 'Try again')}
      </button>
    </div>
  ) : educations.length > 0 ? (
    <div className="mt-4 space-y-3">
      {educations.map((education) => (
        <EducationItem
          key={education.id}
          education={education}
          canEdit={canEdit}
          onEdit={() => setActiveEducation(education)}
          t={t}
        />
      ))}
    </div>
  ) : null;

  return (
    <>
      <ProfileSection
        title={t('education.sectionTitle', 'Education')}
        emptyText={t('education.emptyState', 'No education added yet.')}
        addLabel={t('education.addButton', 'Add education')}
        onAddClick={canEdit ? () => setActiveEducation(null) : undefined}
        addButtonRef={addButtonRef}
        showAdd={canEdit}
      >
        {content}
      </ProfileSection>
      {activeEducation !== undefined && (
        <EducationFormDialog
          education={activeEducation ?? undefined}
          onClose={() => setActiveEducation(undefined)}
          onSave={save}
          onDelete={activeEducation ? remove : undefined}
          restoreFocusRef={addButtonRef}
          t={t}
        />
      )}
    </>
  );
}
