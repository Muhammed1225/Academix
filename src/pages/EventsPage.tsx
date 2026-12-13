import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';

import { errorMessage } from '../api';
import { useCatalog } from '../catalogStore';
import { EventListingCard, PopularEventsCarousel } from '../components/Events';
import { useEvents } from '../events';
import { Icon, Tag } from '../components/ui';
import { eventFilterOptions } from '../data/eventFilterOptions';
import type { Event } from '../data/types';
import { submitEventApplication } from '../eventApplicationsService';
import { tr } from '../i18n';
import { useApp } from '../store';

type MultiSelectFilterKey =
  | 'eventTypes'
  | 'academicFields'
  | 'educationLevels'
  | 'locationModes'
  | 'registrationStatuses'
  | 'prices'
  | 'organizers'
  | 'participation'
  | 'benefits';

type DatePreset = '' | 'today' | 'tomorrow' | 'this-week' | 'this-weekend' | 'next-week' | 'this-month' | 'custom';

interface EventFilters {
  eventTypes: string[];
  academicFields: string[];
  educationLevels: string[];
  locationModes: string[];
  country: string;
  city: string;
  university: string;
  datePreset: DatePreset;
  dateFrom: string;
  dateTo: string;
  registrationStatuses: string[];
  prices: string[];
  organizers: string[];
  participation: string[];
  benefits: string[];
}

const initialEventFilters: EventFilters = {
  eventTypes: [],
  academicFields: [],
  educationLevels: [],
  locationModes: [],
  country: '',
  city: '',
  university: '',
  datePreset: '',
  dateFrom: '',
  dateTo: '',
  registrationStatuses: [],
  prices: [],
  organizers: [],
  participation: [],
  benefits: [],
};

type ActivityTab = 'events' | 'volunteer';

const volunteerExamples: Event[] = [
  {
    id: 'volunteer-green-baku',
    photos: ['/images/bhos-campus.jpg'],
    time: '20 dekabr, 10:00',
    location: 'Dendrologiya Parkı',
    format: 'Üz-üzə',
    entryRequirements: 'Qeydiyyat tələb olunur',
    tag: 'Könüllülük',
    title: 'Yaşıl Bakı kampaniyası',
    description: 'Bakıdakı yaşıl ərazilərin təmizliyi və abadlaşdırılması kampaniyasına qoşulun.',
    host: 'Ekologiya Könüllüləri',
  },
  {
    id: 'volunteer-peer-mentor',
    photos: ['/images/campus_cmu.jpg'],
    time: '22 dekabr, 18:00',
    location: 'Onlayn',
    format: 'Onlayn',
    entryRequirements: 'Qeydiyyat tələb olunur',
    tag: 'Könüllülük',
    title: 'Abituriyentlərə peer mentorluq',
    description: 'Abituriyentlərə universitet seçimi və qəbul prosesində könüllü mentor dəstəyi göstərin.',
    host: 'Academix Könüllü Komandası',
  },
  {
    id: 'volunteer-library',
    photos: ['/images/campus_gates_center.jpg'],
    time: '27 dekabr, 12:00',
    location: 'Mərkəzi Kitabxana',
    format: 'Üz-üzə',
    entryRequirements: 'Qeydiyyat tələb olunur',
    tag: 'Könüllülük',
    title: 'Uşaq kitabxanasına könüllü dəstək',
    description: 'Uşaqlar üçün kitab seçimi, təşkil etmə və oxuma fəaliyyətlərinə könüllü dəstək verin.',
    host: 'Gələcək Nəsil Fondu',
  },
];

function CheckboxFilter<Option extends string>({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: readonly Option[];
  selected: readonly string[];
  onToggle: (option: Option) => void;
}) {
  return (
    <details className="rounded-lg border border-outline-variant/70 p-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-primary [&::-webkit-details-marker]:hidden">
        <span>{tr(title)}</span>
        <span className="flex items-center gap-2">
          {selected.length > 0 && (
            <span className="rounded-full bg-secondary-container px-2 py-0.5 text-xs text-primary">{selected.length}</span>
          )}
          <Icon name="expand_more" className="!text-xl text-on-surface-variant" />
        </span>
      </summary>
      <fieldset className="mt-3 max-h-52 space-y-2 overflow-y-auto">
        <legend className="sr-only">{tr(title)}</legend>
        {options.map((option) => (
          <label key={option} className="flex cursor-pointer items-start gap-2 text-sm text-on-surface-variant">
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={() => onToggle(option)}
              className="mt-0.5 accent-secondary"
            />
            <span>{tr(option)}</span>
          </label>
        ))}
      </fieldset>
    </details>
  );
}

function LocationFilter({
  filters,
  onTextChange,
  onModeToggle,
}: {
  filters: EventFilters;
  onTextChange: (field: 'country' | 'city' | 'university', value: string) => void;
  onModeToggle: (option: string) => void;
}) {
  const selectedCount =
    filters.locationModes.length +
    Number(Boolean(filters.country.trim())) +
    Number(Boolean(filters.city.trim())) +
    Number(Boolean(filters.university.trim()));

  return (
    <details className="rounded-lg border border-outline-variant/70 p-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-primary [&::-webkit-details-marker]:hidden">
        <span>{tr('Location')}</span>
        <span className="flex items-center gap-2">
          {selectedCount > 0 && (
            <span className="rounded-full bg-secondary-container px-2 py-0.5 text-xs text-primary">{selectedCount}</span>
          )}
          <Icon name="expand_more" className="!text-xl text-on-surface-variant" />
        </span>
      </summary>
      <div className="mt-3 space-y-3">
        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-on-surface-variant">{tr('Attendance format')}</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {eventFilterOptions.locationModes.map((mode) => (
              <label key={mode} className="flex cursor-pointer items-center gap-2 text-sm text-on-surface-variant">
                <input
                  type="checkbox"
                  checked={filters.locationModes.includes(mode)}
                  onChange={() => onModeToggle(mode)}
                  className="accent-secondary"
                />
                {tr(mode)}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-2 sm:grid-cols-3">
          {([
            ['country', 'Country'],
            ['city', 'City'],
            ['university', 'University'],
          ] as const).map(([field, label]) => (
            <label key={field} className="block text-xs font-semibold text-on-surface-variant">
              {tr(label)}
              <input
                type="search"
                value={filters[field]}
                onChange={(event) => onTextChange(field, event.target.value)}
                placeholder={tr('Search {p0}', { p0: tr(label).toLocaleLowerCase() })}
                className="input mt-1.5 text-sm font-normal"
              />
            </label>
          ))}
        </div>
      </div>
    </details>
  );
}

function DateFilter({
  filters,
  onPresetChange,
  onDateChange,
}: {
  filters: EventFilters;
  onPresetChange: (preset: DatePreset) => void;
  onDateChange: (field: 'dateFrom' | 'dateTo', value: string) => void;
}) {
  return (
    <details className="rounded-lg border border-outline-variant/70 p-3">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold text-primary [&::-webkit-details-marker]:hidden">
        <span>{tr('Date')}</span>
        <span className="flex items-center gap-2">
          {filters.datePreset && (
            <span className="rounded-full bg-secondary-container px-2 py-0.5 text-xs text-primary">1</span>
          )}
          <Icon name="expand_more" className="!text-xl text-on-surface-variant" />
        </span>
      </summary>
      <div className="mt-3">
        <label className="block text-xs font-semibold text-on-surface-variant">
          {tr('Date range')}
          <select
            value={filters.datePreset}
            onChange={(event) => onPresetChange(event.target.value as DatePreset)}
            className="input mt-1.5 text-sm font-normal"
          >
            <option value="">{tr('Any date')}</option>
            <option value="today">{tr('Today')}</option>
            <option value="tomorrow">{tr('Tomorrow')}</option>
            <option value="this-week">{tr('This Week')}</option>
            <option value="this-weekend">{tr('This Weekend')}</option>
            <option value="next-week">{tr('Next Week')}</option>
            <option value="this-month">{tr('This Month')}</option>
            <option value="custom">{tr('Custom Date Range')}</option>
          </select>
        </label>
        {filters.datePreset === 'custom' && (
          <div className="mt-3 grid grid-cols-2 gap-2">
            <label className="block text-xs font-semibold text-on-surface-variant">
              {tr('From')}
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(event) => onDateChange('dateFrom', event.target.value)}
                className="input mt-1.5 text-sm font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-on-surface-variant">
              {tr('To')}
              <input
                type="date"
                value={filters.dateTo}
                onChange={(event) => onDateChange('dateTo', event.target.value)}
                className="input mt-1.5 text-sm font-normal"
              />
            </label>
          </div>
        )}
      </div>
    </details>
  );
}

interface DateRange {
  start?: Date;
  end?: Date;
}

function parseLocalDate(value: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date: Date, count: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + count);
  return result;
}

function endOfDay(date: Date) {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
}

function getDateRange(filters: EventFilters): DateRange | undefined {
  if (!filters.datePreset) return undefined;
  if (filters.datePreset === 'custom') {
    const end = parseLocalDate(filters.dateTo);
    return {
      start: parseLocalDate(filters.dateFrom),
      end: end ? endOfDay(end) : undefined,
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (filters.datePreset === 'today') return { start: today, end: endOfDay(today) };
  if (filters.datePreset === 'tomorrow') {
    const tomorrow = addDays(today, 1);
    return { start: tomorrow, end: endOfDay(tomorrow) };
  }

  const startOfWeek = addDays(today, -((today.getDay() + 6) % 7));
  if (filters.datePreset === 'this-week') return { start: startOfWeek, end: endOfDay(addDays(startOfWeek, 6)) };
  if (filters.datePreset === 'this-weekend') {
    const saturday = addDays(startOfWeek, 5);
    return { start: saturday, end: endOfDay(addDays(saturday, 1)) };
  }
  if (filters.datePreset === 'next-week') {
    const nextWeek = addDays(startOfWeek, 7);
    return { start: nextWeek, end: endOfDay(addDays(nextWeek, 6)) };
  }

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  return { start: monthStart, end: endOfDay(monthEnd) };
}

function matchesText(value: string, search: string) {
  return !search.trim() || value.toLowerCase().includes(search.trim().toLowerCase());
}

function filterEvents(allEvents: Event[], filters: EventFilters) {
  const dateRange = getDateRange(filters);
  return allEvents.filter((event) => {
    const metadata = event.filterMetadata;
    // Events without filter data are only listed while nothing is filtered.
    if (!metadata) return JSON.stringify(filters) === JSON.stringify(initialEventFilters);
    const eventDate = parseLocalDate(metadata.eventDate);
    const matchesDate =
      !dateRange ||
      Boolean(
        eventDate &&
          (!dateRange.start || eventDate >= dateRange.start) &&
          (!dateRange.end || eventDate <= dateRange.end),
      );

    return (
      (filters.eventTypes.length === 0 || metadata.eventTypes.some((value) => filters.eventTypes.includes(value))) &&
      (filters.academicFields.length === 0 ||
        metadata.academicFields.length === 0 ||
        metadata.academicFields.some((value) => filters.academicFields.includes(value))) &&
      (filters.educationLevels.length === 0 ||
        metadata.educationLevels.some((value) => filters.educationLevels.includes(value))) &&
      (filters.locationModes.length === 0 || filters.locationModes.includes(metadata.locationMode)) &&
      matchesText(metadata.country, filters.country) &&
      matchesText(metadata.city, filters.city) &&
      matchesText(metadata.university, filters.university) &&
      matchesDate &&
      (filters.registrationStatuses.length === 0 || filters.registrationStatuses.includes(metadata.registrationStatus)) &&
      (filters.prices.length === 0 || filters.prices.includes(metadata.price)) &&
      (filters.organizers.length === 0 || filters.organizers.includes(metadata.organizer)) &&
      (filters.participation.length === 0 || metadata.participation.some((value) => filters.participation.includes(value))) &&
      (filters.benefits.length === 0 || metadata.benefits.some((value) => filters.benefits.includes(value)))
    );
  });
}

function EventPhotoGallery({ event }: { event: Event }) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const photoCount = event.photos.length;

  useEffect(() => {
    if (photoCount < 2) return undefined;
    const timeoutId = window.setTimeout(() => {
      setActivePhotoIndex((current) => (current + 1) % photoCount);
    }, 10_000);
    return () => window.clearTimeout(timeoutId);
  }, [activePhotoIndex, photoCount]);

  const changePhoto = (direction: number) => {
    setActivePhotoIndex((current) => (current + direction + photoCount) % photoCount);
  };

  return (
    <section
      aria-label={tr('Photos for {p0}', { p0: event.title })}
      aria-roledescription="carousel"
      className="relative overflow-hidden rounded-xl bg-surface-container-low"
    >
      <div
        role="group"
        aria-roledescription="slide"
        aria-label={tr('{p0} of {p1}', { p0: activePhotoIndex + 1, p1: photoCount })}
        className="relative"
      >
        <img
          src={event.photos[activePhotoIndex]}
          alt={tr('{p0} event photo {p1}', { p0: event.title, p1: activePhotoIndex + 1 })}
          className="h-[240px] w-full object-cover sm:h-[420px]"
        />
        {photoCount > 1 && (
          <>
            <button
              type="button"
              onClick={() => changePhoto(-1)}
              aria-label={tr('Previous event photo')}
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-primary shadow-float transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
            >
              <Icon name="chevron_left" />
            </button>
            <button
              type="button"
              onClick={() => changePhoto(1)}
              aria-label={tr('Next event photo')}
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-primary shadow-float transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
            >
              <Icon name="chevron_right" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}

function EventApplicationPanel({ event }: { event: Event }) {
  const user = useApp((state) => state.user);
  const authChecked = useApp((state) => state.authChecked);
  const showToast = useApp((state) => state.showToast);
  const reloadEvents = useCatalog((state) => state.reloadEvents);
  const [submitted, setSubmitted] = useState(Boolean(event.applied));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const submitApplication = async (formEvent: FormEvent<HTMLFormElement>) => {
    formEvent.preventDefault();
    if (!user) return;
    const formData = new FormData(formEvent.currentTarget);
    setSubmitting(true);
    setError('');
    try {
      await submitEventApplication({
        eventId: event.id,
        name: String(formData.get('name') ?? ''),
        email: String(formData.get('email') ?? ''),
        message: String(formData.get('message') ?? ''),
      });
      setSubmitted(true);
      showToast(tr('Application submitted for {p0}', { p0: event.title }), 'check');
      void reloadEvents();
    } catch (reason) {
      setError(errorMessage(reason, tr('Unable to submit your application. Please try again.')));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card h-fit p-5 sm:p-6" aria-labelledby="event-application-heading">
      <p className="eyebrow text-secondary">{tr('Join this event')}</p>
      <h2 id="event-application-heading" className="mt-1 font-headline text-xl font-semibold text-primary">{tr('Submit an application')}</h2>
      <p className="mt-2 text-sm text-on-surface-variant">{tr('Tell the event host a little about yourself and why you would like to attend.')}</p>
      {!authChecked ? (
        <p role="status" className="mt-5 text-sm text-on-surface-variant">{tr('Checking your account…')}</p>
      ) : !user ? (
        <div className="mt-5 rounded-lg bg-surface-container-low p-4">
          <p className="text-sm text-on-surface-variant">{tr('Sign in to submit an application for this event.')}</p>
          <Link to="/auth" className="btn-primary mt-3 inline-flex">{tr('Sign in to apply')}</Link>
        </div>
      ) : (
        <form className="mt-5 space-y-4" onSubmit={submitApplication}>
          <label className="block text-sm font-medium text-primary">
            {tr('Full name')}
            <input name="name" autoComplete="name" defaultValue={user.name} required maxLength={100} className="input mt-1.5" />
          </label>
          <label className="block text-sm font-medium text-primary">
            {tr('Email address')}
            <input type="email" name="email" autoComplete="email" defaultValue={user.email} required maxLength={254} className="input mt-1.5" />
          </label>
          <label className="block text-sm font-medium text-primary">
            {tr('Why would you like to attend?')}
            <textarea name="message" rows={4} minLength={20} maxLength={1000} required className="input mt-1.5 resize-y" />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-error">{error}</p>}
          {submitted && (
            <p role="status" className="text-sm font-medium text-on-tertiary-container">
              {tr('Your application has been submitted.')}
            </p>
          )}
          <button type="submit" disabled={submitting || submitted} className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60">
            <Icon name={submitted ? 'check' : 'send'} />
            {submitting ? tr('Submitting…') : submitted ? tr('Application submitted') : tr('Submit application')}
          </button>
        </form>
      )}
    </section>
  );
}

export default function EventsPage() {
  const { eventId } = useParams();
  const events = useEvents();
  const loaded = useCatalog((state) => state.loaded) && events.length > 0;
  const event = eventId ? events.find((item) => item.id === eventId) : undefined;

  const [activeTab, setActiveTab] = useState<ActivityTab>('events');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<EventFilters>(initialEventFilters);
  const filteredEvents = useMemo(() => filterEvents(events, filters), [events, filters]);
  const activeFilterCount =
    filters.eventTypes.length +
    filters.academicFields.length +
    filters.educationLevels.length +
    filters.locationModes.length +
    Number(Boolean(filters.country.trim())) +
    Number(Boolean(filters.city.trim())) +
    Number(Boolean(filters.university.trim())) +
    Number(Boolean(filters.datePreset)) +
    filters.registrationStatuses.length +
    filters.prices.length +
    filters.organizers.length +
    filters.participation.length +
    filters.benefits.length;
  const invalidDateRange =
    filters.datePreset === 'custom' && Boolean(filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo);

  const toggleSelection = (key: MultiSelectFilterKey, value: string) => {
    setFilters((current) => {
      const selected = current[key];
      return {
        ...current,
        [key]: selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value],
      };
    });
  };

  if (eventId && !event && !loaded) {
    return <p role="status" className="mx-auto max-w-3xl text-sm text-on-surface-variant">{tr('Loading events…')}</p>;
  }

  if (eventId && !event) {
    return (
      <div className="mx-auto max-w-3xl">
        <Link to="/events" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:underline">
          <Icon name="arrow_back" /> {tr('All events')}
        </Link>
        <div className="card p-8 text-center">
          <h1 className="font-headline text-2xl font-semibold text-primary">{tr('Event not found')}</h1>
          <p className="mt-2 text-sm text-on-surface-variant">{tr('This event may no longer be available.')}</p>
        </div>
      </div>
    );
  }

  if (event) {
    const similarEvents = events
      .filter((item) => item.id !== event.id)
      .sort((first, second) =>
        Number(second.format === event.format) - Number(first.format === event.format) ||
        (second.attending ?? 0) - (first.attending ?? 0),
      )
      .slice(0, 3);

    return (
      <article className="mx-auto w-full max-w-content">
        <Link to="/events" className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-secondary hover:underline">
          <Icon name="arrow_back" /> {tr('All events')}
        </Link>
        <EventPhotoGallery key={event.id} event={event} />

        <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,13fr)_minmax(0,7fr)]">
          <section className="card p-5 sm:p-6" aria-labelledby="event-details-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="eyebrow text-secondary">{tr('Event details')}</p>
              <Tag tone={event.tag === tr('Verified AMA') ? 'green' : 'neutral'}>{event.tag}</Tag>
            </div>
            <h1 id="event-details-heading" className="mt-2 font-headline text-3xl font-semibold text-primary">{event.title}</h1>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-surface-container-low p-3">
                <dt className="eyebrow">{tr('Time')}</dt>
                <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-primary">
                  <Icon name="schedule" className="!text-[18px] text-secondary" /> {event.time}
                </dd>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <dt className="eyebrow">{tr('Location')}</dt>
                <dd className="mt-1 flex items-start gap-2 text-sm font-medium text-primary">
                  <Icon name="location_on" className="!text-[18px] text-secondary" /> {event.location}
                </dd>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <dt className="eyebrow">{tr('Format')}</dt>
                <dd className="mt-1 text-sm font-medium text-primary">{event.format}</dd>
              </div>
              <div className="rounded-lg bg-surface-container-low p-3">
                <dt className="eyebrow">{tr('Entry requirements')}</dt>
                <dd className="mt-1 text-sm font-medium text-primary">{event.entryRequirements}</dd>
              </div>
            </dl>
            <div className="mt-5 border-t border-outline-variant/50 pt-4">
              <h2 className="font-headline text-lg font-semibold text-primary">{tr('General information')}</h2>
              <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">{event.description}</p>
              <p className="mt-3 text-sm font-medium text-secondary">{event.host}</p>
              {event.attending !== undefined && (
                <p className="mt-2 text-xs text-on-surface-variant">{tr('{p0} attending', { p0: event.attending })}</p>
              )}
            </div>
          </section>
          <EventApplicationPanel key={event.id} event={event} />
        </div>

        {similarEvents.length > 0 && (
          <section className="mt-10" aria-labelledby="similar-events-heading">
            <div className="mb-4">
              <p className="eyebrow text-secondary">{tr('Keep exploring')}</p>
              <h2 id="similar-events-heading" className="mt-1 font-headline text-2xl font-semibold text-primary">{tr('Similar events')}</h2>
            </div>
            <div className="grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {similarEvents.map((similarEvent) => <EventListingCard key={similarEvent.id} event={similarEvent} />)}
            </div>
          </section>
        )}
      </article>
    );
  }

  return (
    <section className="mx-auto w-full max-w-content" aria-labelledby="events-heading">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" aria-label={tr('Back to feed')} className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low">
            <Icon name="arrow_back" />
          </Link>
          <div className="min-w-0">
            <p className="eyebrow text-secondary">{tr('Discover events')}</p>
            <h1 id="events-heading" className="mt-1 font-headline text-2xl font-semibold text-primary sm:text-3xl">
              {activeTab === 'events' ? tr('Browse events') : 'Könüllülüklər'}
            </h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              {activeTab === 'events'
                ? tr('Explore upcoming AMAs, hackathons, and community events.')
                : tr('Explore upcoming volunteer opportunities.')}
            </p>
          </div>
        </div>
        {activeTab === 'events' && (
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="event-filters-panel"
            onClick={() => setFiltersOpen((open) => !open)}
            className="mt-1 inline-flex shrink-0 items-center gap-1.5 rounded-full border border-outline-variant bg-white px-3 py-2 text-sm font-medium text-primary shadow-sm transition hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
          >
            <Icon name="tune" className="!text-[18px] text-on-surface-variant" />
            <span>{tr('Filter')}</span>
            {activeFilterCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary-container px-1 text-[11px] text-primary">
                {activeFilterCount}
              </span>
            )}
          </button>
        )}
      </div>
      <div className="mb-5 inline-flex rounded-full border border-outline-variant bg-white p-1" role="tablist" aria-label="Tədbirlər və könüllülüklər">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'events'}
          onClick={() => setActiveTab('events')}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
            activeTab === 'events' ? 'bg-secondary text-white' : 'text-primary hover:bg-surface-container-low'
          }`}
        >
          Tədbirlər
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'volunteer'}
          onClick={() => setActiveTab('volunteer')}
          className={`rounded-full px-4 py-2 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary ${
            activeTab === 'volunteer' ? 'bg-secondary text-white' : 'text-primary hover:bg-surface-container-low'
          }`}
        >
          Könüllülüklər
        </button>
      </div>
      {activeTab === 'events' ? (
      <>
      <section
        id="event-filters-panel"
        hidden={!filtersOpen}
        className="card mb-5 p-4 sm:p-5"
        aria-labelledby="event-filters-heading"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="event-filters-heading" className="font-headline text-lg font-semibold text-primary">{tr('Filter events')}</h2>
            <p className="mt-1 text-xs text-on-surface-variant">{tr('Choose multiple options within a category to broaden your results.')}</p>
          </div>
          <button
            type="button"
            disabled={activeFilterCount === 0}
            onClick={() => setFilters({ ...initialEventFilters })}
            className="text-sm font-semibold text-secondary hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            {tr('Clear all')}
          </button>
        </div>
        <div className="mt-4 grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <CheckboxFilter
            title="Event type"
            options={eventFilterOptions.eventTypes}
            selected={filters.eventTypes}
            onToggle={(value) => toggleSelection('eventTypes', value)}
          />
          <CheckboxFilter
            title="Academic field"
            options={eventFilterOptions.academicFields}
            selected={filters.academicFields}
            onToggle={(value) => toggleSelection('academicFields', value)}
          />
          <CheckboxFilter
            title="Education level"
            options={eventFilterOptions.educationLevels}
            selected={filters.educationLevels}
            onToggle={(value) => toggleSelection('educationLevels', value)}
          />
          <LocationFilter
            filters={filters}
            onTextChange={(field, value) => setFilters((current) => ({ ...current, [field]: value }))}
            onModeToggle={(value) => toggleSelection('locationModes', value)}
          />
          <DateFilter
            filters={filters}
            onPresetChange={(datePreset) => setFilters((current) => ({ ...current, datePreset }))}
            onDateChange={(field, value) => setFilters((current) => ({ ...current, [field]: value }))}
          />
          <CheckboxFilter
            title="Registration status"
            options={eventFilterOptions.registrationStatuses}
            selected={filters.registrationStatuses}
            onToggle={(value) => toggleSelection('registrationStatuses', value)}
          />
          <CheckboxFilter
            title="Price"
            options={eventFilterOptions.prices}
            selected={filters.prices}
            onToggle={(value) => toggleSelection('prices', value)}
          />
          <CheckboxFilter
            title="Organizer"
            options={eventFilterOptions.organizers}
            selected={filters.organizers}
            onToggle={(value) => toggleSelection('organizers', value)}
          />
          <CheckboxFilter
            title="Participation"
            options={eventFilterOptions.participation}
            selected={filters.participation}
            onToggle={(value) => toggleSelection('participation', value)}
          />
          <CheckboxFilter
            title="Additional benefits"
            options={eventFilterOptions.benefits}
            selected={filters.benefits}
            onToggle={(value) => toggleSelection('benefits', value)}
          />
        </div>
      </section>
      {invalidDateRange && (
        <p role="alert" className="mt-3 text-sm font-medium text-error">{tr('The start date must be on or before the end date.')}</p>
      )}
      <p className="mt-4 text-xs font-medium text-on-surface-variant" aria-live="polite">
        {tr('Showing {p0} of {p1} available events', { p0: filteredEvents.length, p1: events.length })}
      </p>
      {filteredEvents.length > 0 ? (
        <>
          <div className="mt-4">
            <PopularEventsCarousel eventList={filteredEvents} />
          </div>
          <div className="mt-5 grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((availableEvent) => <EventListingCard key={availableEvent.id} event={availableEvent} />)}
          </div>
        </>
      ) : (
        <div className="card mt-5 p-8 text-center">
          <h2 className="font-headline text-xl font-semibold text-primary">{tr('No events match these filters')}</h2>
          <p className="mt-2 text-sm text-on-surface-variant">{tr('Try changing your criteria or clearing all filters.')}</p>
          <button
            type="button"
            onClick={() => setFilters({ ...initialEventFilters })}
            className="btn-primary mx-auto mt-4"
          >
            {tr('Clear filters')}
          </button>
        </div>
      )}
      </>
      ) : (
        <section aria-label="Könüllülük elanları">
          <p className="mt-1 text-xs font-medium text-on-surface-variant" aria-live="polite">
            {volunteerExamples.length} könüllülük göstərilir
          </p>
          <div className="mt-4">
            <PopularEventsCarousel eventList={volunteerExamples} />
          </div>
          <div className="mt-5 grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {volunteerExamples.map((volunteer) => (
              <article key={volunteer.id} className="card flex h-full min-h-[498px] flex-col overflow-hidden text-left">
                <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-container via-secondary/80 to-[#86c7ce]">
                  <div aria-hidden="true" className="absolute -right-8 -top-12 h-48 w-48 rounded-full border-[20px] border-white/15" />
                  <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-primary/60 to-transparent" />
                  <Icon name="volunteer_activism" className="absolute bottom-4 left-5 !text-5xl text-white/90" />
                  <span className="absolute right-3 top-3 rounded-full bg-primary/80 px-3 py-1 text-xs font-semibold text-white">{volunteer.tag}</span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h2 className="font-headline text-lg font-semibold leading-normal text-primary sm:text-xl">{volunteer.title}</h2>
                  <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{volunteer.description}</p>
                  <p className="mt-3 text-xs font-medium text-secondary">{volunteer.host}</p>
                  <div className="mt-auto grid min-h-12 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 border-t border-outline-variant/50 pt-3">
                    <span className="flex min-w-0 items-center gap-1.5 text-xs leading-normal text-on-surface-variant">
                      <Icon name="schedule" className="shrink-0 !text-[16px] text-secondary" />
                      <span className="line-clamp-2">{volunteer.time}</span>
                    </span>
                    <span className="flex min-w-0 items-center justify-end gap-1.5 text-right text-xs leading-normal text-on-surface-variant">
                      <Icon name="location_on" className="shrink-0 !text-[16px] text-secondary" />
                      <span className="line-clamp-2">{volunteer.location}</span>
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
