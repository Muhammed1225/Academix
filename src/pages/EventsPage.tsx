import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';

import { errorMessage } from '../api';
import { useCatalog } from '../catalogStore';
import { EventListingCard, PopularEventsCarousel } from '../components/Events';
import { useEvents } from '../events';
import { Icon, Tag } from '../components/ui';
import type { Event } from '../data/types';
import { submitEventApplication } from '../eventApplicationsService';
import { tr } from '../i18n';
import { useApp } from '../store';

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
      <div className="mb-5 flex items-center gap-3">
        <Link to="/" aria-label={tr('Back to feed')} className="rounded-full p-2 text-on-surface-variant hover:bg-surface-container-low">
          <Icon name="arrow_back" />
        </Link>
        <div>
          <p className="eyebrow text-secondary">{tr('Discover events')}</p>
          <h1 id="events-heading" className="mt-1 font-headline text-2xl font-semibold text-primary sm:text-3xl">{tr('Browse events')}</h1>
          <p className="mt-1 text-sm text-on-surface-variant">{tr('Explore upcoming AMAs, hackathons, and community events.')}</p>
        </div>
      </div>
      <p className="text-xs font-medium text-on-surface-variant" aria-live="polite">
        {tr(events.length === 1 ? 'Showing {p0} available event' : 'Showing {p0} available events', { p0: events.length })}
      </p>
      <div className="mt-4">
        <PopularEventsCarousel />
      </div>
      <div className="mt-5 grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {events.map((availableEvent) => <EventListingCard key={availableEvent.id} event={availableEvent} />)}
      </div>
    </section>
  );
}
