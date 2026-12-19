import { useT, tr, trParts } from '../i18n';
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { Avatar, Icon, MetricTile } from '../components/ui';
import UniversityAdmissionCalculator from '../components/UniversityAdmissionCalculator';
import { isAdmissionPredictionRequest } from '../data/admission';
import { useColleges } from '../catalogStore';
import { universities } from '../data/educationOptions';
import { universityByName } from '../data/universitiesCatalog';
import type { College, Post } from '../data/types';
import { useApp } from '../store';

const normalizeName = (name: string) => name.replace(/\s*\([^)]*\)/g, '').trim().toLocaleLowerCase('en');

/** Hours since a post was published; undefined when the date is unknown. */
function postAgeInHours(post: Post) {
  if (!post.publishedAt) return undefined;
  const published = Date.parse(post.publishedAt);
  return Number.isNaN(published) ? undefined : Math.max(0, (Date.now() - published) / 3_600_000);
}

function collegeForUniversity(colleges: College[], university: string) {
  const catalogEntry = universityByName(university);
  if (!catalogEntry) return undefined;
  return colleges.find((college) =>
    (college.slug ?? college.id) === catalogEntry.slug
    || college.id === catalogEntry.id,
  );
}

function UniversityCard({ university, college }: { university: string; college?: College }) {
  const admissionPointAverages = college?.majors.flatMap((major) => {
    const latestScore = [...(major.dimStyleIllustrativeScores ?? [])].sort((a, b) => b.year - a.year)[0];
    return latestScore ? [latestScore.points] : [];
  }) ?? [];
  const averageAdmissionPoints = admissionPointAverages.length
    ? String(Math.round(admissionPointAverages.reduce((total, points) => total + points, 0) / admissionPointAverages.length))
    : '—';
  const campusImage = college ? (
    <img
      src={college.heroImage}
      alt={tr('{p0} campus', { p0: tr(university) })}
      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
    />
  ) : (
    <div className="flex h-full items-center justify-center bg-gradient-to-br from-secondary-fixed to-surface-container-high">
      <Icon name="account_balance" className="!text-6xl text-secondary" />
    </div>
  );
  const details = (
    <>
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-headline text-2xl font-semibold text-primary">{tr(university)}</h2>
        <Icon name="arrow_forward" className="text-secondary transition group-hover:translate-x-1" />
      </div>
      <p className="mt-1 text-sm text-on-surface-variant">
        {college ? `${tr(college.location)} • ${tr(college.kind)}` : tr('University profile coming soon')}
      </p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <MetricTile value={college?.stats.find((stat) => stat.label === 'Student Body')?.value ?? '—'} label={tr('Students')} />
        <MetricTile value={averageAdmissionPoints} label={tr('Avg. admission points')} />
        <MetricTile value={college ? String(college.majorCount) : '—'} label={tr('Majors')} />
      </div>
      <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-secondary">
        {college ? tr('View university page') : tr('Full university page unavailable')}
        <Icon name="open_in_new" className="!text-[17px]" />
      </p>
    </>
  );

  return college ? (
    <Link to={`/colleges/${college.slug ?? college.id}`} className="card group block overflow-hidden transition hover:shadow-float lg:flex lg:h-full lg:flex-col">
      <div className="relative aspect-[16/9] overflow-hidden bg-secondary-fixed lg:aspect-auto lg:min-h-0 lg:flex-1">
        {campusImage}
        <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold">
          <span className="h-2 w-2 rounded-full bg-on-tertiary-container" /> {tr('{p0} Mentors', { p0: college.mentorCount })}
        </span>
      </div>
      <div className="p-4 lg:flex-none">{details}</div>
    </Link>
  ) : (
    <article className="card overflow-hidden">
      <div className="relative aspect-[16/9] overflow-hidden bg-secondary-fixed">{campusImage}</div>
      <div className="p-5">{details}</div>
    </article>
  );
}

function UniversitySections({ university, college }: { university: string; college?: College }) {
  const posts = useApp((state) => state.posts);
  const majors = college?.majors.slice(0, 3) ?? [];
  const relatedPosts = posts.filter((post) => college && post.universityId === college.id);
  const popularPosts = relatedPosts
    .filter((post) => {
      const age = postAgeInHours(post);
      return age !== undefined && age <= 7 * 24;
    })
    .sort((a, b) => (b.likes + b.commentCount) - (a.likes + a.commentCount))
    .slice(0, 3);
  const popularStudents = (college?.mentors ?? [])
    .filter((mentor) => mentor.role === 'scholar')
    .sort((a, b) => b.reviews - a.reviews || b.rating - a.rating)
    .slice(0, 3);
  const sections = [
    {
      id: 'popular',
      href: college ? `/colleges/${college.id}#news` : undefined,
      emoji: '🔥',
      get title() { return tr('Popular this week'); },
      content: popularPosts.length ? (
        <ul className="space-y-1.5">
          {popularPosts.map((post) => (
            <li key={post.id} className="rounded-lg bg-surface-container-low px-2.5 py-2">
              <span className="block line-clamp-2 text-[13px] font-semibold text-primary">{post.title ?? tr('University community post')}</span>
              <span className="mt-1 block line-clamp-2 text-[11px] text-on-surface-variant">{post.body}</span>
              <span className="mt-1 flex items-center gap-1 text-[10px] text-on-surface-variant">
                <Icon name="thumb_up" className="!text-[13px]" /> {post.likes}
                <span aria-hidden="true">·</span> {tr('{p0} comments', { p0: post.commentCount })}
                <span aria-hidden="true">·</span> {post.timeAgo}
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-on-surface-variant">{tr('No posts about {p0} in the past week yet.', { p0: tr(university) })}</p>,
    },
    {
      id: 'majors',
      href: college ? `/colleges/${college.id}/majors` : undefined,
      emoji: '🎓',
      get title() { return tr('Majors'); },
      content: majors.length ? (
        <div className="space-y-1.5">
          {majors.map((major) => {
            const scores = [...(major.dimStyleIllustrativeScores ?? [])].sort((a, b) => a.year - b.year);
            const latest = scores[scores.length - 1];
            const previous = scores.length > 1 ? scores[scores.length - 2] : latest;
            const projected = latest
              ? Math.max(0, Math.min(700, latest.points + (latest.points - (previous?.points ?? latest.points))))
              : undefined;
            return (
              <div key={major.id} className="rounded-lg bg-surface-container-low px-2.5 py-1.5">
                <span className="block truncate text-[13px] font-semibold text-primary">{tr(major.name)}</span>
                <span className="block text-[11px] text-on-surface-variant">{tr(major.category)}</span>
                {latest && projected !== undefined ? (
                  <div className="mt-1 grid grid-cols-2 gap-1.5 text-[11px]">
                    <span className="text-on-surface-variant">{tr('{p0} past:', { p0: latest.year })} <strong className="text-primary">{latest.points}</strong></span>
                    <span className="text-secondary">{tr('{p0} projected:', { p0: latest.year + 1 })} <strong>{projected}</strong></span>
                  </div>
                ) : <span className="mt-1 block text-[11px] text-on-surface-variant">{tr('Point requirements unavailable')}</span>}
              </div>
            );
          })}
          <p className="pt-1 text-[10px] leading-relaxed text-on-surface-variant">
            {tr('Illustrative DIM-scale estimates out of 700, not official university cutoffs. Projections extend the most recent year-to-year trend.')}
          </p>
        </div>
      ) : <p className="text-sm text-on-surface-variant">{tr('Major information for {p0} is not available yet.', { p0: tr(university) })}</p>,
    },
    {
      id: 'students',
      href: college ? `/colleges/${college.id}#mentors` : undefined,
      emoji: '🌟',
      get title() { return tr('Popular students & alumni'); },
      content: popularStudents.length ? (
        <ul className="space-y-2">
          {popularStudents.map((mentor) => (
            <li key={mentor.id} className="flex items-center gap-2 rounded-lg bg-surface-container-low p-2">
              <Avatar src={mentor.avatar} name={mentor.name} size={40} rounded="rounded-full" verified />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-primary">{mentor.name}</span>
                <span className="block truncate text-[11px] text-on-surface-variant">{trParts(mentor.program)}</span>
                <span className="flex items-center gap-1 text-[10px] text-on-surface-variant">
                  <Icon name="star" fill className="!text-[13px] text-secondary" />
                  {tr('{p0} · {p1} reviews', { p0: mentor.rating.toFixed(1), p1: mentor.reviews })}
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-on-surface-variant">{tr('No student or alumni profiles are available for {p0} yet.', { p0: tr(university) })}</p>,
    },
  ];

  return (
    <div className="grid auto-rows-fr gap-3 sm:grid-cols-2">
      {sections.map((section) => {
        const className = `card flex min-h-[288px] min-w-0 flex-col p-3 ${section.id === 'popular' ? 'sm:row-span-2' : ''} ${section.href ? 'transition hover:border-secondary/40 hover:shadow-float focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary' : ''}`;
        const content = (
          <>
            <h3 className="mb-1.5 flex items-center gap-2 font-headline text-base font-semibold text-primary">
              <span aria-hidden="true" className="text-xl">{section.emoji}</span>
              {section.title}
              {section.href && <Icon name="arrow_forward" className="ml-auto text-secondary" />}
            </h3>
            <div className="min-h-0 flex-1 overflow-y-auto">{section.content}</div>
          </>
        );
        return section.href ? (
          <Link key={section.id} to={section.href} className={className} aria-label={tr('View {p0} for {p1}', { p0: section.title, p1: tr(university) })}>
            {content}
          </Link>
        ) : (
          <section key={section.id} className={className}>{content}</section>
        );
      })}
    </div>
  );
}

function UniversityListingCard({
  university,
  college,
  selected,
  onSelect,
}: {
  university: string;
  college?: College;
  selected: boolean;
  onSelect: () => void;
}) {
  const studentCount = college?.stats.find((stat) => stat.label === 'Student Body')?.value;
  const catalogEntry = universityByName(university);
  const coverImage = catalogEntry?.slug === 'baku-state-university'
    ? '/images/bdu-banner.jpg'
    : catalogEntry?.slug === 'baku-engineering-university'
      ? '/images/bmu-banner.jpg'
      : catalogEntry?.slug === 'azerbaijan-medical-university'
        ? '/images/atu-banner.jpg'
        : catalogEntry?.slug === 'azerbaijan-institute-of-theology'
          ? '/images/azerbaijan-theology-institute-banner.jpg'
          : catalogEntry?.slug === 'azerbaijan-state-oil-and-industry-university'
            ? '/images/adnsu-banner.jpg'
            : catalogEntry?.slug === 'azerbaijan-state-university-of-economics-unec'
              ? '/images/unec-banner.jpg'
              : catalogEntry?.slug === 'azerbaijan-technical-university'
                ? '/images/aztu-banner.jpg'
                : catalogEntry?.slug === 'azerbaijan-university'
                  ? '/images/au-banner.jpg'
                  : college?.heroImage;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`card group overflow-hidden text-left transition hover:-translate-y-0.5 hover:shadow-float ${selected ? 'ring-2 ring-secondary' : ''}`}
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-primary-container via-secondary/80 to-[#86c7ce]">
        {college ? (
          <img src={coverImage} alt={tr('{p0} campus', { p0: tr(university) })} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <>
            <div className="absolute -right-8 -top-12 h-48 w-48 rounded-full border-[20px] border-white/15" />
            <div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-primary/60 to-transparent" />
            <Icon name="account_balance" className="absolute bottom-4 left-5 !text-5xl text-white/90" />
          </>
        )}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-primary">{college ? tr('Campus hub') : tr('University')}</span>
      </div>
      <div className="p-4">
        <div className="flex items-start gap-2">
          <h3 className="min-h-12 flex-1 font-headline text-lg font-semibold leading-snug text-primary">{tr(university)}</h3>
          <Icon name="arrow_forward" className="mt-1 text-secondary transition group-hover:translate-x-1" />
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-on-surface-variant">
          <Icon name="location_on" className="!text-[17px]" />
          {college ? `${tr(college.location)} • ${tr(college.kind)}` : tr('Azerbaijan • University')}
        </p>
        {studentCount && <p className="mt-3 text-xs font-medium text-on-surface-variant">{tr('{p0} students listed', { p0: studentCount })}</p>}
        <p className="mt-4 border-t border-outline-variant/50 pt-3 text-sm font-semibold text-secondary">{selected ? tr('Selected for preview') : college ? tr('Open campus preview') : tr('Preview university')}</p>
      </div>
    </button>
  );
}

/** University names stay in English for routing and filters; a search may use the English or the translated name. */
function universityMatches(university: string, query: string) {
  const needle = query.trim().toLocaleLowerCase();
  return [university, tr(university)].some((name) => name.toLocaleLowerCase().includes(needle));
}

function isUniversityName(university: string, value: string) {
  const needle = value.trim().toLocaleLowerCase();
  return [university, tr(university)].some((name) => name.toLocaleLowerCase() === needle);
}

export default function CollegesPage() {
  const t = useT();
  const navigate = useNavigate();
  const colleges = useColleges();
  const location = useLocation();
  const routeState: unknown = location.state;
  const routeRequest = routeState && typeof routeState === 'object' && 'admissionCalculatorRequest' in routeState
    ? routeState.admissionCalculatorRequest
    : undefined;
  const initialAdmissionRequest = isAdmissionPredictionRequest(routeRequest)
    ? routeRequest
    : undefined;
  const defaultUniversity = universities.find((name) => normalizeName(name) === normalizeName('Baku Higher Oil School'));
  const requestedUniversity = new URLSearchParams(location.search).get('university');
  const initialUniversity = universities.find((name) => normalizeName(name) === normalizeName(requestedUniversity ?? ''))
    ?? defaultUniversity
    ?? 'Baku Higher Oil School (BHOS)';
  const [admissionCalculatorOpen, setAdmissionCalculatorOpen] = useState(Boolean(initialAdmissionRequest));
  const [query, setQuery] = useState(() => tr(initialUniversity));
  const [selectedUniversity, setSelectedUniversity] = useState(initialUniversity);
  const [searchMessage, setSearchMessage] = useState('');
  const [isUniversityMenuOpen, setIsUniversityMenuOpen] = useState(false);
  const [showAllUniversities, setShowAllUniversities] = useState(false);
  const [activeUniversityIndex, setActiveUniversityIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(12);
  const searchId = useId();
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const selectedCollege = collegeForUniversity(colleges, selectedUniversity);
  const matchingUniversities = useMemo(
    () => showAllUniversities
      ? universities
      : universities.filter((university) => universityMatches(university, query)),
    [query, showAllUniversities],
  );
  const filteredUniversities = useMemo(() => {
    const trimmedQuery = query.trim();
    if (selectedUniversity && trimmedQuery && [selectedUniversity, tr(selectedUniversity)].some((name) => normalizeName(trimmedQuery) === normalizeName(name))) {
      return universities;
    }
    return universities.filter((university) => universityMatches(university, trimmedQuery));
  }, [query, selectedUniversity]);
  useEffect(() => {
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !searchContainerRef.current?.contains(event.target)) {
        setIsUniversityMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handleOutsidePointerDown);
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown);
  }, []);

  const selectUniversity = (value: string) => {
    const match = universities.find((university) => isUniversityName(university, value));
    if (!match) {
      setSearchMessage(tr('Choose a university from the list.'));
      return;
    }
    setQuery(tr(match));
    setSelectedUniversity(match);
    setSearchMessage('');
    setIsUniversityMenuOpen(false);
    setShowAllUniversities(false);
  };

  const submitSearch = (event: FormEvent) => {
    event.preventDefault();
    const exactMatch = universities.find((university) => isUniversityName(university, query));
    selectUniversity(exactMatch ?? (isUniversityMenuOpen ? matchingUniversities[activeUniversityIndex] ?? query : query));
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setIsUniversityMenuOpen(true);
      setActiveUniversityIndex((index) => Math.min(index + 1, matchingUniversities.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setIsUniversityMenuOpen(true);
      setActiveUniversityIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === 'Escape') {
      setIsUniversityMenuOpen(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-headline text-3xl font-semibold text-primary sm:text-4xl">{t('colleges.exploreUniversities', 'Explore Universities')}</h1>
          <p className="mt-2 max-w-2xl text-on-surface-variant">
            {tr('Find university hubs, explore academic programs, and connect with current students and mentors.')}
          </p>
        </div>
        <div className="w-full space-y-3 lg:w-[135%] lg:max-w-none">
          <button
            type="button"
            onClick={() => setAdmissionCalculatorOpen(true)}
            className="card group flex w-full items-center gap-3 border-secondary/20 bg-gradient-to-r from-secondary-fixed/70 to-white p-4 text-left transition hover:-translate-y-0.5 hover:border-secondary/40 hover:shadow-float"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-secondary shadow-sm">
              <Icon name="query_stats" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-primary">{tr('Which universities can I get into?')}</span>
              <span className="mt-1 block text-xs text-on-surface-variant">{t('colleges.exploreAdmissionPossibilitiesBasedOn', 'Explore admission possibilities based on your exam results, compare your scores with university requirements, and see where you could be a strong fit.')}</span>
            </span>
            <Icon name="arrow_forward" className="shrink-0 text-secondary transition group-hover:translate-x-1" />
          </button>
          <div ref={searchContainerRef} className="w-full">
            <form onSubmit={submitSearch} className="w-full">
              <label htmlFor={searchId} className="sr-only">{t('colleges.searchUniversities', 'Search universities')}</label>
              <div className="relative">
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
                <input
                  id={searchId}
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={isUniversityMenuOpen}
                  aria-controls={`${searchId}-options`}
                  aria-activedescendant={isUniversityMenuOpen && matchingUniversities[activeUniversityIndex] ? `${searchId}-option-${activeUniversityIndex}` : undefined}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedUniversity('');
                    setSearchMessage('');
                    setVisibleCount(12);
                    setActiveUniversityIndex(0);
                    setShowAllUniversities(false);
                    setIsUniversityMenuOpen(true);
                  }}
                  onFocus={() => setIsUniversityMenuOpen(true)}
                  onKeyDown={handleSearchKeyDown}
                  placeholder={tr('Search')}
                  autoComplete="off"
                  className="input rounded-full pl-10 pr-20"
                />
                {(query || selectedUniversity) && (
                  <button
                    type="button"
                    aria-label={tr('Clear university search')}
                    onClick={() => {
                      setQuery('');
                      setSelectedUniversity('');
                      setSearchMessage('');
                      setVisibleCount(12);
                      setIsUniversityMenuOpen(false);
                      setShowAllUniversities(false);
                    }}
                    className="absolute right-10 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high"
                  >
                    <Icon name="close" className="!text-base" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label={isUniversityMenuOpen ? tr('Close university list') : tr('Open university list')}
                  aria-expanded={isUniversityMenuOpen}
                  onClick={() => {
                    const willOpen = !isUniversityMenuOpen;
                    setIsUniversityMenuOpen(willOpen);
                    setShowAllUniversities(willOpen);
                    setActiveUniversityIndex(0);
                  }}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-on-surface-variant transition hover:bg-surface-container-high"
                >
                  <Icon name="arrow_drop_down" />
                </button>
                {isUniversityMenuOpen && (
                  <ul
                    id={`${searchId}-options`}
                    role="listbox"
                    className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-outline-variant bg-white py-1 shadow-float"
                  >
                    {matchingUniversities.length ? matchingUniversities.map((university, index) => (
                      <li
                        key={university}
                        id={`${searchId}-option-${index}`}
                        role="option"
                        aria-selected={university === selectedUniversity}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveUniversityIndex(index)}
                        onClick={() => selectUniversity(university)}
                        className={`cursor-pointer px-4 py-2.5 text-sm text-on-surface hover:bg-surface-container-low ${index === activeUniversityIndex ? 'bg-surface-container-low' : ''}`}
                      >
                        {tr(university)}
                      </li>
                    )) : (
                      <li role="option" aria-disabled="true" className="px-4 py-2.5 text-sm text-on-surface-variant">{t('colleges.noUniversitiesFound', 'No universities found.')}</li>
                    )}
                  </ul>
                )}
              </div>
              {searchMessage && <p role="status" className="mt-2 text-sm text-on-surface-variant">{searchMessage}</p>}
            </form>
          </div>
        </div>
      </div>

      {selectedUniversity && <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,0.9fr)_auto_minmax(0,1.5fr)]">
        <UniversityCard university={selectedUniversity} college={selectedCollege} />
        <div aria-hidden="true" className="flex items-center justify-center gap-8 py-1 lg:flex-col lg:justify-around lg:py-8">
          {Array.from({ length: 4 }, (_, index) => (
            <span key={index}>
              <Icon name="south" className="text-secondary lg:hidden" />
              <Icon name="arrow_forward" className="hidden text-secondary lg:inline-flex" />
            </span>
          ))}
        </div>
        <UniversitySections university={selectedUniversity} college={selectedCollege} />
      </div>}

      <section id="browse-universities" aria-labelledby="university-listings-title" className="scroll-mt-24 space-y-5">
        <div>
          <p className="eyebrow text-secondary">{t('colleges.findYourCampus', 'Find your campus')}</p>
          <h2 id="university-listings-title" className="mt-1 font-headline text-2xl font-semibold text-primary sm:text-3xl">{t('colleges.browseUniversities', 'Browse universities')}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">{t('colleges.compareCampusHubsStudentCommunities', 'Compare campus hubs, student communities, and academic programs.')}</p>
        </div>
        <p className="text-xs font-medium text-on-surface-variant" aria-live="polite">
          {tr('Showing {p0} of {p1} universities', { p0: Math.min(visibleCount, filteredUniversities.length), p1: filteredUniversities.length })}
        </p>
        {filteredUniversities.length ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredUniversities.slice(0, visibleCount).map((university) => {
              const college = collegeForUniversity(colleges, university);
              return (
                <UniversityListingCard
                  key={university}
                  university={university}
                  college={college}
                  selected={normalizeName(university) === normalizeName(selectedUniversity)}
                  onSelect={() => {
                    const universityEntry = universityByName(university);
                    if (universityEntry) navigate(`/colleges/${universityEntry.slug}`);
                  }}
                />
              );
            })}
          </div>
        ) : (
          <div className="card p-8 text-center text-sm text-on-surface-variant">{t('colleges.noUniversitiesMatchThatSearch', 'No universities match that search.')}</div>
        )}
        {visibleCount < filteredUniversities.length && (
          <div className="flex justify-center">
            <button type="button" onClick={() => setVisibleCount((count) => count + 12)} className="btn-outline">
              {tr('Show more universities')} <Icon name="expand_more" />
            </button>
          </div>
        )}
      </section>

      <UniversityAdmissionCalculator
        open={admissionCalculatorOpen}
        onClose={() => setAdmissionCalculatorOpen(false)}
        initialRequest={initialAdmissionRequest}
      />
    </div>
  );
}
