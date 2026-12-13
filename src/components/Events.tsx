import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import type { Event } from '../data/types';
import { useEvents } from '../events';
import { tr } from '../i18n';
import { Icon, Tag } from './ui';

const isVerified = (event: Event) => event.tag === tr('Verified AMA') || event.tag.includes('Verified');

export function PopularEventsCarousel({ eventList }: { eventList?: Event[] }) {
  const allEvents = useEvents();
  const events = eventList ?? allEvents;
  const popularEvents = useMemo(
    () => [...events].sort((first, second) => (second.attending ?? 0) - (first.attending ?? 0)).slice(0, 7),
    [events],
  );
  const [activeSlide, setActiveSlide] = useState(0);

  const currentSlide = popularEvents.length ? activeSlide % popularEvents.length : 0;

  useEffect(() => {
    setActiveSlide(0);
  }, [popularEvents]);

  useEffect(() => {
    if (popularEvents.length < 2) return undefined;
    const intervalId = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % popularEvents.length);
    }, 15_000);
    return () => window.clearInterval(intervalId);
  }, [popularEvents]);

  if (popularEvents.length === 0) return null;

  const showPrevious = () => {
    setActiveSlide((current) => (current - 1 + popularEvents.length) % popularEvents.length);
  };
  const showNext = () => {
    setActiveSlide((current) => (current + 1) % popularEvents.length);
  };

  return (
    <section
      aria-label={tr('Most popular upcoming events')}
      aria-roledescription="carousel"
      className="relative overflow-hidden rounded-xl border border-secondary-fixed bg-gradient-to-br from-primary-container via-secondary/80 to-[#86c7ce] text-white"
    >
      <div aria-hidden="true" className="absolute -right-8 -top-20 h-72 w-72 rounded-full border-[28px] border-white/15" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-primary/70 to-transparent" />
      <div
        className="relative z-10 flex transition-transform duration-500 ease-in-out"
        style={{ transform: `translateX(-${currentSlide * 100}%)` }}
        aria-live="off"
      >
        {popularEvents.map((event, index) => (
          <article
            key={event.id}
            className="relative flex min-h-[330px] w-full shrink-0 items-center px-14 py-8 sm:px-20 md:px-24"
            aria-roledescription="slide"
            aria-label={tr('{p0} of {p1}', { p0: index + 1, p1: popularEvents.length })}
          >
            <Link
              to={`/events/${event.id}`}
              aria-label={tr('Open {p0} event details', { p0: event.title })}
              className="absolute inset-0 z-10 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
            />
            <div className="max-w-4xl">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-primary">{tr('Popular upcoming event')}</span>
                <Tag tone="neutral">{event.tag}</Tag>
              </div>
              <h2 className="font-headline text-3xl font-semibold leading-tight text-white sm:text-4xl">
                {event.title}
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/90 sm:text-base">{event.description}</p>
              <p className="mt-2 text-sm font-medium text-white/90">{event.host}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/95">
                <span className="flex items-center gap-2">
                  <Icon name="schedule" className="!text-[18px]" /> {event.time}
                </span>
                <span className="flex items-center gap-2">
                  <Icon name="location_on" className="!text-[18px]" /> {event.location}
                </span>
                {event.attending !== undefined && <span>{tr('{p0} attending', { p0: event.attending })}</span>}
              </div>
            </div>
          </article>
        ))}
      </div>
      {popularEvents.length > 1 && (
        <>
          <button
            type="button"
            onClick={showPrevious}
            aria-label={tr('Previous featured event')}
            className="absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-primary shadow-float transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Icon name="chevron_left" />
          </button>
          <button
            type="button"
            onClick={showNext}
            aria-label={tr('Next featured event')}
            className="absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-primary shadow-float transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Icon name="chevron_right" />
          </button>
          <span className="absolute bottom-3 right-4 z-20 rounded-full bg-primary/70 px-3 py-1 text-xs font-semibold text-white">
            {currentSlide + 1} / {popularEvents.length}
          </span>
        </>
      )}
    </section>
  );
}

export function EventCard({ event }: { event: Event }) {
  return (
    <Link
      to={`/events/${event.id}`}
      aria-label={tr('View event: {p0}', { p0: event.title })}
      className="block rounded-xl border border-secondary-fixed bg-surface-container-low p-4 transition hover:border-secondary hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-secondary">{event.time}</span>
        <Tag tone={isVerified(event) ? 'green' : 'neutral'}>{event.tag}</Tag>
      </div>
      <div className="mt-2 font-semibold text-primary">{event.title}</div>
      <div className="mt-1 text-xs text-on-surface-variant">{event.host}</div>
      {event.attending !== undefined && (
        <div className="mt-3 text-xs font-medium text-secondary">{tr('{p0} attending', { p0: event.attending })}</div>
      )}
    </Link>
  );
}

export function EventListingCard({ event }: { event: Event }) {
  return (
    <Link
      to={`/events/${event.id}`}
      aria-label={tr('View event: {p0}', { p0: event.title })}
      className="card group flex h-full min-h-[498px] flex-col overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-float focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-container via-secondary/80 to-[#86c7ce]">
        <div aria-hidden="true" className="absolute -right-8 -top-12 h-48 w-48 rounded-full border-[20px] border-white/15" />
        <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-primary/60 to-transparent" />
        <Icon name="event" className="absolute bottom-4 left-5 !text-5xl text-white/90" />
        <span className="absolute right-3 top-3 rounded-full bg-primary/80 px-3 py-1 text-xs font-semibold text-white">{event.tag}</span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="font-headline text-lg font-semibold leading-normal text-primary sm:text-xl">{event.title}</h2>
        <p className="mt-3 text-sm leading-relaxed text-on-surface-variant">{event.description}</p>
        <p className="mt-3 text-xs font-medium text-secondary">{event.host}</p>
        <div className="mt-auto grid min-h-12 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-center gap-3 border-t border-outline-variant/50 pt-3">
          <span className="flex min-w-0 items-center gap-1.5 text-xs leading-normal text-on-surface-variant">
            <Icon name="schedule" className="shrink-0 !text-[16px] text-secondary" />
            <span className="line-clamp-2">{event.time}</span>
          </span>
          <span className="flex min-w-0 items-center justify-end gap-1.5 text-right text-xs leading-normal text-on-surface-variant">
            <Icon name="location_on" className="shrink-0 !text-[16px] text-secondary" />
            <span className="line-clamp-2">{event.location}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}

export function UpcomingEventsPanel() {
  const events = useEvents();
  const volunteerAnnouncements = [
    {
      id: 'volunteer-green-baku',
      title: 'Yaşıl Bakı kampaniyası',
      host: 'Ekologiya Könüllüləri',
      time: '20 dekabr, 10:00',
      location: 'Dendrologiya Parkı',
    },
    {
      id: 'volunteer-peer-mentor',
      title: 'Abituriyentlərə peer mentorluq',
      host: 'Academix Könüllü Komandası',
      time: '22 dekabr, 18:00',
      location: 'Onlayn',
    },
    {
      id: 'volunteer-library',
      title: 'Uşaq kitabxanasına könüllü dəstək',
      host: 'Gələcək Nəsil Fondu',
      time: '27 dekabr, 12:00',
      location: 'Mərkəzi Kitabxana',
    },
  ];
  return (
    <section className="card p-5" aria-labelledby="upcoming-events-heading">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="upcoming-events-heading" className="font-headline text-xl font-semibold text-primary">
          <Link to="/events" className="hover:text-secondary focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">
            {tr('Upcoming Events')}
          </Link>
        </h2>
        <Link to="/events" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-secondary hover:underline">
          {tr('View all')} <Icon name="arrow_forward" className="!text-sm" />
        </Link>
      </div>
      <div className="space-y-3">
        {events.length === 0 && <p className="text-sm text-on-surface-variant">{tr('No upcoming events right now.')}</p>}
        {events.slice(0, 2).map((event) => <EventCard key={event.id} event={event} />)}
      </div>
      <div className="mt-5 border-t border-outline-variant/60 pt-4">
        <h3 className="mb-3 font-headline text-base font-semibold text-primary">Könüllülük elanları</h3>
        <div className="space-y-3">
          {volunteerAnnouncements.map((announcement) => (
            <Link
              key={announcement.id}
              to="/events"
              className="block rounded-xl border border-secondary-fixed bg-surface-container-low p-4 transition hover:border-secondary hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-secondary">{announcement.time}</span>
                <Tag tone="neutral">Könüllülük</Tag>
              </div>
              <div className="mt-2 font-semibold text-primary">{announcement.title}</div>
              <div className="mt-1 text-xs text-on-surface-variant">{announcement.host}</div>
              <div className="mt-3 flex items-center gap-1.5 text-xs font-medium text-secondary">
                <Icon name="location_on" className="!text-[16px]" />
                {announcement.location}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
