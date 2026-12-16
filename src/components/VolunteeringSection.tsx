import { useCallback, useEffect, useRef, useState, type FormEvent, type RefObject } from 'react';

import { errorMessage } from '../api';
import { createVolunteering, deleteVolunteering, listVolunteering, updateVolunteering } from '../volunteeringApi';
import { useT } from '../i18n';
import type { VolunteerCause, Volunteering, VolunteeringInput } from '../data/experienceTypes';
import ProfileSection from './ProfileSection';
import { Chip, Icon, Modal } from './ui';

interface VolunteeringFormValues {
  role: string;
  organization: string;
  cause: VolunteerCause | '';
  startYear: string;
  endYear: string;
  isCurrent: boolean;
  description: string;
}

type ErrorField = 'role' | 'organization' | 'startYear' | 'endYear';
type FormErrors = Partial<Record<ErrorField, string>>;
const causes: VolunteerCause[] = ['Education', 'Environment', 'Health', 'Community', 'Animals', 'Other'];

function initialValues(entry?: Volunteering): VolunteeringFormValues {
  return {
    role: entry?.role ?? '',
    organization: entry?.organization ?? '',
    cause: entry?.cause ?? '',
    startYear: entry ? String(entry.startYear) : '',
    endYear: entry?.endYear == null ? '' : String(entry.endYear),
    isCurrent: entry?.isCurrent ?? false,
    description: entry?.description ?? '',
  };
}

function validate(values: VolunteeringFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.role.trim()) errors.role = 'Enter a role.';
  if (!values.organization.trim()) errors.organization = 'Enter an organization.';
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

function sortedVolunteering(entries: Volunteering[]) {
  return [...entries].sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return b.startYear - a.startYear;
  });
}

function VolunteeringItem({
  entry,
  canEdit,
  onEdit,
  t,
}: {
  entry: Volunteering;
  canEdit: boolean;
  onEdit: () => void;
  t: (key: string, fallback?: string) => string;
}) {
  const details = [entry.organization, entry.cause].filter(Boolean).join(' · ');
  const endYear = entry.isCurrent || entry.endYear == null
    ? t('volunteering.present', 'Present')
    : entry.endYear;

  return (
    <article className="group relative rounded-xl border border-outline-variant/50 p-4 transition hover:border-secondary/40">
      {canEdit && (
        <button
          type="button"
          onClick={onEdit}
          aria-label={t('volunteering.editItem', 'Edit volunteering')}
          className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant opacity-100 transition hover:bg-surface-container-low hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        >
          <Icon name="edit" className="!text-[18px]" />
        </button>
      )}
      <div className={canEdit ? 'pr-8' : ''}>
        <h3 className="font-semibold text-primary">{entry.role}</h3>
        {details && <p className="mt-0.5 text-sm text-on-surface-variant">{details}</p>}
        <p className="mt-1 text-xs text-on-surface-variant">{entry.startYear} – {endYear}</p>
        {entry.description && (
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-on-surface-variant">{entry.description}</p>
        )}
      </div>
    </article>
  );
}

function VolunteeringFormDialog({
  entry,
  onClose,
  onSave,
  onDelete,
  restoreFocusRef,
  t,
}: {
  entry?: Volunteering;
  onClose: () => void;
  onSave: (input: VolunteeringInput) => Promise<void>;
  onDelete?: () => Promise<void>;
  restoreFocusRef: RefObject<HTMLButtonElement>;
  t: (key: string, fallback?: string) => string;
}) {
  const [values, setValues] = useState(() => initialValues(entry));
  const [touched, setTouched] = useState<Partial<Record<ErrorField, boolean>>>({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const errors = validate(values);
  const isValid = Object.keys(errors).length === 0;
  const years = Array.from({ length: 111 }, (_, index) => new Date().getFullYear() + 10 - index);

  useEffect(() => {
    const dialog = dialogRef.current;
    const trigger = restoreFocusRef.current;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    dialog?.querySelector<HTMLElement>('input:not([type="checkbox"])')?.focus();

    const trapTab = (event: KeyboardEvent) => {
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

    document.addEventListener('keydown', trapTab);
    return () => {
      document.removeEventListener('keydown', trapTab);
      if (trigger?.isConnected) trigger.focus();
      else previouslyFocused?.focus();
    };
  }, [restoreFocusRef]);

  const showError = (field: ErrorField) => Boolean(errors[field] && touched[field]);
  const touch = (field: ErrorField) => setTouched((current) => ({ ...current, [field]: true }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched({ role: true, organization: true, startYear: true, endYear: true });
    if (!isValid) return;
    setSaving(true);
    setFormError('');
    try {
      await onSave({
        role: values.role.trim(),
        organization: values.organization.trim(),
        cause: values.cause || null,
        startYear: Number(values.startYear),
        endYear: values.isCurrent ? null : Number(values.endYear),
        isCurrent: values.isCurrent,
        description: values.description.trim() || null,
      });
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('volunteering.saveError', 'Unable to save this volunteering experience. Please try again.')));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete || !window.confirm(t('volunteering.deleteConfirmation', 'Delete this volunteering experience? This cannot be undone.'))) return;
    setDeleting(true);
    setFormError('');
    try {
      await onDelete();
      onClose();
    } catch (reason) {
      setFormError(errorMessage(reason, t('volunteering.deleteError', 'Unable to delete this volunteering experience. Please try again.')));
    } finally {
      setDeleting(false);
    }
  };

  const fieldError = (field: ErrorField) => showError(field) && (
    <p id={`volunteering-${field}-error`} className="mt-1 text-xs text-error">{errors[field]}</p>
  );
  const title = entry ? t('volunteering.editTitle', 'Edit volunteering') : t('volunteering.addTitle', 'Add volunteering');

  return (
    <Modal open onClose={() => closeHandler.current()} label={title} width="max-w-2xl" dialogRef={dialogRef}>
      <div className="p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-headline text-2xl font-semibold text-primary">{title}</h2>
          <button
            type="button"
            onClick={() => closeHandler.current()}
            aria-label={t('volunteering.closeDialog', 'Close dialog')}
            className="rounded-full p-2 text-on-surface-variant transition hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Icon name="close" />
          </button>
        </div>

        <form onSubmit={(event) => void handleSubmit(event)} className="mt-5 space-y-4">
          <div>
            <label htmlFor="volunteering-role" className="block text-sm font-semibold text-primary">{t('volunteering.role', 'Role')}</label>
            <input
              id="volunteering-role"
              required
              maxLength={100}
              placeholder={t('volunteering.rolePlaceholder', 'Event Volunteer')}
              value={values.role}
              onChange={(event) => setValues((current) => ({ ...current, role: event.target.value }))}
              onBlur={() => touch('role')}
              aria-invalid={showError('role')}
              aria-describedby={showError('role') ? 'volunteering-role-error' : undefined}
              className="input mt-1.5"
            />
            {fieldError('role')}
          </div>

          <div>
            <label htmlFor="volunteering-organization" className="block text-sm font-semibold text-primary">{t('volunteering.organization', 'Organization')}</label>
            <input
              id="volunteering-organization"
              required
              maxLength={100}
              value={values.organization}
              onChange={(event) => setValues((current) => ({ ...current, organization: event.target.value }))}
              onBlur={() => touch('organization')}
              aria-invalid={showError('organization')}
              aria-describedby={showError('organization') ? 'volunteering-organization-error' : undefined}
              className="input mt-1.5"
            />
            {fieldError('organization')}
          </div>

          <div>
            <p className="text-sm font-semibold text-primary">{t('volunteering.cause', 'Cause')}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t('volunteering.cause', 'Cause')}>
              {causes.map((cause) => (
                <Chip
                  key={cause}
                  active={values.cause === cause}
                  ariaPressed={values.cause === cause}
                  onClick={() => setValues((current) => ({ ...current, cause: current.cause === cause ? '' : cause }))}
                >
                  {t(`volunteering.cause.${cause}`, cause)}
                </Chip>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="volunteering-start-year" className="block text-sm font-semibold text-primary">{t('volunteering.startYear', 'Start year')}</label>
            <select
              id="volunteering-start-year"
              required
              value={values.startYear}
              onChange={(event) => {
                setValues((current) => ({ ...current, startYear: event.target.value }));
                touch('startYear');
              }}
              onBlur={() => touch('startYear')}
              aria-invalid={showError('startYear')}
              aria-describedby={showError('startYear') ? 'volunteering-startYear-error' : undefined}
              className="input mt-1.5"
            >
              <option value="">{t('volunteering.selectYear', 'Select year')}</option>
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
            {t('volunteering.currentlyVolunteerHere', 'I currently volunteer here')}
          </label>

          {!values.isCurrent && (
            <div>
              <label htmlFor="volunteering-end-year" className="block text-sm font-semibold text-primary">{t('volunteering.endYear', 'End year')}</label>
              <select
                id="volunteering-end-year"
                required
                value={values.endYear}
                onChange={(event) => {
                  setValues((current) => ({ ...current, endYear: event.target.value }));
                  touch('endYear');
                }}
                onBlur={() => touch('endYear')}
                aria-invalid={showError('endYear')}
                aria-describedby={showError('endYear') ? 'volunteering-endYear-error' : undefined}
                className="input mt-1.5"
              >
                <option value="">{t('volunteering.selectYear', 'Select year')}</option>
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
              {fieldError('endYear')}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between gap-3">
              <label htmlFor="volunteering-description" className="text-sm font-semibold text-primary">{t('volunteering.description', 'Description')}</label>
              <span className="text-xs text-on-surface-variant">{values.description.length}/200</span>
            </div>
            <textarea
              id="volunteering-description"
              maxLength={200}
              rows={3}
              value={values.description}
              onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
              className="input mt-1.5 resize-y"
            />
          </div>

          {formError && <p role="alert" className="text-sm text-error">{formError}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-4">
            <div>
              {entry && onDelete && (
                <button type="button" onClick={() => void handleDelete()} disabled={saving || deleting} className="btn-ghost !px-3 text-error">
                  {deleting ? t('volunteering.deleting', 'Deleting…') : t('volunteering.delete', 'Delete')}
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => closeHandler.current()} className="btn-outline">
                {t('volunteering.cancel', 'Cancel')}
              </button>
              <button type="submit" disabled={!isValid || saving || deleting} className="btn-primary">
                {saving ? t('volunteering.saving', 'Saving…') : t('volunteering.save', 'Save')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default function VolunteeringSection({ ownerId, canEdit }: { ownerId: string; canEdit: boolean }) {
  const t = useT();
  const [entries, setEntries] = useState<Volunteering[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [activeEntry, setActiveEntry] = useState<Volunteering | null | undefined>();
  const addButtonRef = useRef<HTMLButtonElement>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError('');
    try {
      const result = await listVolunteering(ownerId, { signal, includeProfileId: !canEdit });
      if (signal?.aborted) return;
      setEntries(sortedVolunteering(result));
    } catch (reason) {
      if (!signal?.aborted) setLoadError(errorMessage(reason, t('volunteering.loadError', 'Unable to load volunteering experience. Please try again.')));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [ownerId, canEdit, t]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  const save = async (input: VolunteeringInput) => {
    if (!canEdit) throw new Error(t('volunteering.ownerOnly', 'Only the profile owner can edit volunteering experience.'));
    const result = activeEntry
      ? await updateVolunteering(ownerId, activeEntry.id, input)
      : await createVolunteering(ownerId, input);
    setEntries((current) => sortedVolunteering([...current.filter((item) => item.id !== result.id), result]));
  };

  const remove = async () => {
    if (!canEdit || !activeEntry) throw new Error(t('volunteering.ownerOnly', 'Only the profile owner can edit volunteering experience.'));
    await deleteVolunteering(ownerId, activeEntry.id);
    setEntries((current) => current.filter((item) => item.id !== activeEntry.id));
  };

  const content = loading ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="status" className="text-sm text-on-surface-variant">{t('volunteering.loading', 'Loading volunteering experience…')}</p>
    </div>
  ) : loadError ? (
    <div className="mt-4 rounded-xl bg-surface-container-low p-6 text-center">
      <p role="alert" className="text-sm text-on-surface-variant">{loadError}</p>
      <button type="button" onClick={() => void load()} className="mt-2 text-sm font-semibold text-secondary hover:underline">
        {t('volunteering.retry', 'Try again')}
      </button>
    </div>
  ) : entries.length > 0 ? (
    <div className="mt-4 space-y-3">
      {entries.map((entry) => (
        <VolunteeringItem
          key={entry.id}
          entry={entry}
          canEdit={canEdit}
          onEdit={() => setActiveEntry(entry)}
          t={t}
        />
      ))}
    </div>
  ) : null;

  return (
    <>
      <ProfileSection
        title={t('volunteering.sectionTitle', 'Volunteering')}
        emptyText={t('volunteering.emptyState', 'No volunteering experience added yet.')}
        addLabel={t('volunteering.addButton', 'Add volunteering')}
        onAddClick={canEdit ? () => setActiveEntry(null) : undefined}
        addButtonRef={addButtonRef}
        showAdd={canEdit}
      >
        {content}
      </ProfileSection>
      {activeEntry !== undefined && (
        <VolunteeringFormDialog
          entry={activeEntry ?? undefined}
          onClose={() => setActiveEntry(undefined)}
          onSave={save}
          onDelete={activeEntry ? remove : undefined}
          restoreFocusRef={addButtonRef}
          t={t}
        />
      )}
    </>
  );
}
