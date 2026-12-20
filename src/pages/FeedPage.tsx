import { useT, tr } from '../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useOutletContext, useSearchParams } from 'react-router-dom';

import PostCard from '../components/PostCard';
import { UpcomingEventsPanel } from '../components/Events';
import { Avatar, Icon, cx } from '../components/ui';
import { useCatalog, useColleges } from '../catalogStore';
import { majors as majorOptions, universities } from '../data/educationOptions';
import { canUseProfileFrames } from '../data/profileFrames';
import type { Post, PostType, Verification } from '../data/types';
import { displayName } from '../data/userIdentity';
import { useApp } from '../store';
import type { FeedSearchContext } from '../components/Layout';

function normalized(value: string) {
  return value.normalize('NFC').toLocaleLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

type FeedAuthorFilter = 'prospective' | 'student-alumni' | 'faculty-representative' | 'mentors';
const postTypeFilters: { id: PostType; label: string }[] = [
  { id: 'normal', get label() { return tr('Normal posts'); } },
  { id: 'question', get label() { return tr('Questions'); } },
  { id: 'answer', get label() { return tr('Answers'); } },
];

const authorFilters: { id: FeedAuthorFilter; label: string }[] = [
  { id: 'prospective', get label() { return tr('Prospective students'); } },
  { id: 'student-alumni', get label() { return tr('Students / Alumni'); } },
  { id: 'faculty-representative', get label() { return tr('Faculty representatives'); } },
  { id: 'mentors', get label() { return tr('Mentors'); } },
];
function feedMajorOptionsFor(colleges: ReturnType<typeof useColleges>) {
  return [...new Set([
    ...majorOptions,
    ...colleges.flatMap((college) => [
      ...college.majorCategories.filter((category) => category !== 'All Disciplines'),
      ...college.majors.map((major) => major.name),
    ]),
  ])].sort((first, second) => first.localeCompare(second));
}
const verificationFilters: { id: Verification; label: string }[] = [
  { id: 'gold', get label() { return tr('Gold verified'); } },
  { id: 'edu', get label() { return tr('Institution verified'); } },
  { id: 'unverified', get label() { return tr('Unverified accounts'); } },
];
const currentYear = new Date().getFullYear();
const graduationYearOptions = Array.from({ length: 12 }, (_, index) => String(currentYear - 5 + index));

function authorFiltersFromSearch(searchParams: URLSearchParams): FeedAuthorFilter[] {
  const slugs = searchParams.getAll('postsFrom');
  return authorFilters.map((filter) => filter.id).filter((id) =>
    slugs.includes(id) || (id === 'student-alumni' && slugs.includes('student-scholar')),
  );
}

function postMatchesAuthorFilter(post: Post, filter: FeedAuthorFilter) {
  const isMentor = Boolean(post.authorIsMentor);
  if (filter === 'mentors') return isMentor;
  if (filter === 'student-alumni') return post.authorType === 'Student Scholar';
  if (filter === 'faculty-representative') return post.authorType === 'Faculty Representative';
  return post.authorType === 'Prospective';
}

function postGraduationYear(post: Post) {
  const details = `${post.author.education ?? ''} ${post.author.subtitle}`;
  const fullYear = details.match(/(?:class of\s*)?(20\d{2})/i)?.[1];
  if (fullYear) return fullYear;
  const shortYear = details.match(/(?:class of\s*)?['’](\d{2})\b/i)?.[1];
  if (!shortYear) return '';
  const year = Number(shortYear);
  return String(year >= 70 ? 1900 + year : 2000 + year);
}

const protocol = [
  ['bg-amber-500', 'Gold Verified', 'Faculty / Admissions Dean'],
  ['bg-secondary', 'Institution Verified', 'Active Matriculated Scholar'],
  ['bg-prospective', 'Prospective', 'Applicant / Candidate'],
  ['bg-error', 'Unverified Account', 'Institutional identity not yet reviewed'],
];

function ProfileSummary() {
  const user = useApp((s) => s.user);

  if (!user) return (
    <div className="card p-4">
      <p className="font-semibold text-primary">{tr('Your Academix profile')}</p>
      <p className="mt-1 text-xs text-on-surface-variant">{tr('Sign in to view and complete your profile.')}</p>
      <Link to="/auth" className="mt-3 inline-flex text-sm font-semibold text-secondary hover:underline">{tr('Sign up / Log in')}</Link>
    </div>
  );
  const subtitle = user.university && user.major
    ? `${tr(user.major)} • ${tr(user.university)}${user.graduationYear ? ` • ${tr('Class of {p0}', { p0: user.graduationYear })}` : ''}`
    : tr('Academix community member');

  return (
    <div className="card overflow-hidden p-0">
      <div className="h-16 bg-gradient-to-r from-primary-container via-secondary-fixed to-primary/10" />
      <div className="px-4 pb-4">
        <Link
          to="/profile"
          aria-label={tr('View your profile')}
          className="-mt-8 flex w-fit rounded-full ring-4 ring-white transition hover:opacity-90"
        >
          <Avatar src={user.photo || undefined} name={displayName(user.name, user.email)} size={64} rounded="rounded-full" profileFrame={canUseProfileFrames(user) ? user.profileFrame : undefined} />
        </Link>
        <Link to="/profile" className="mt-2 block font-semibold text-primary hover:text-secondary hover:underline">
          {displayName(user.name, user.email)}
        </Link>
        <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">{subtitle}</p>
        <div className="mt-3 border-t border-outline-variant/50 pt-3">
          <Link to="/profile" className="text-sm font-semibold text-secondary hover:underline">
            {tr('View your profile')}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function FeedPage() {
  const t = useT();
  const posts = useApp((s) => s.posts);
  const postsLoaded = useApp((s) => s.postsLoaded);
  const showPost = useApp((s) => s.showPost);
  const colleges = useColleges();
  const channels = useCatalog((s) => s.channels);
  const feedMajorOptions = useMemo(() => feedMajorOptionsFor(colleges), [colleges]);
  const [channel, setChannel] = useState('all');
  const [selectedAuthorFilters, setSelectedAuthorFilters] = useState<FeedAuthorFilter[]>([]);
  const [selectedVerifications, setSelectedVerifications] = useState<Verification[]>([]);
  const [selectedGraduationYears, setSelectedGraduationYears] = useState<string[]>([]);
  const [selectedPostTypes, setSelectedPostTypes] = useState<PostType[]>([]);
  const [partnershipsOnly, setPartnershipsOnly] = useState(false);
  const [universitySearch, setUniversitySearch] = useState('');
  const [majorSearch, setMajorSearch] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [authorFilterOpen, setAuthorFilterOpen] = useState(false);
  const {
    query,
    selectedUniversities,
    selectedMajors,
    setSelectedUniversities,
    setSelectedMajors,
    removeUniversity,
    removeMajor,
  } = useOutletContext<FeedSearchContext>();
  const authorFilterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedAuthorFilters(authorFiltersFromSearch(new URLSearchParams(location.search)));
  }, [location.search]);

  const updateAuthorFilters = (update: (current: FeedAuthorFilter[]) => FeedAuthorFilter[]) => {
    const next = update(selectedAuthorFilters);
    setSelectedAuthorFilters(next);
    const params = new URLSearchParams(searchParams);
    params.delete('postsFrom');
    next.forEach((filter) => params.append('postsFrom', filter));
    setSearchParams(params, { replace: true });
  };

  const clearAllFilters = () => {
    updateAuthorFilters(() => []);
    setSelectedVerifications([]);
    setSelectedGraduationYears([]);
    setSelectedPostTypes([]);
    setPartnershipsOnly(false);
    setSelectedUniversities([]);
    setSelectedMajors([]);
    setUniversitySearch('');
    setMajorSearch('');
  };

  const visibleUniversities = universities
    .filter((name) => normalized(name).includes(normalized(universitySearch)))
    .slice(0, 80);
  const visibleMajors = feedMajorOptions
    .filter((name) => normalized(name).includes(normalized(majorSearch)))
    .slice(0, 80);

  useEffect(() => {
    if (!authorFilterOpen) return;
    const closeOnOutsidePointer = (event: Event) => {
      if (!(event.target instanceof Node) || !authorFilterRef.current?.contains(event.target)) setAuthorFilterOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAuthorFilterOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [authorFilterOpen]);

  // Shared links (/#post-<id>) open at the post, also when it is not among the loaded ones.
  const linkedPostId = location.hash.startsWith('#post-') ? decodeURIComponent(location.hash.slice(6)) : '';
  const linkedPostLoaded = posts.some((post) => post.id === linkedPostId);
  useEffect(() => {
    if (!linkedPostId || !postsLoaded) return;
    if (linkedPostLoaded) document.getElementById(`post-${linkedPostId}`)?.scrollIntoView({ block: 'start' });
    else void showPost(linkedPostId);
  }, [linkedPostId, linkedPostLoaded, postsLoaded, showPost]);

  const normalizedQuery = normalized(query);
  const visible = posts.filter((post) => {
    if (channel !== 'all' && post.channelId !== channel) return false;
    if (selectedAuthorFilters.length && !selectedAuthorFilters.some((filter) => postMatchesAuthorFilter(post, filter))) return false;
    if (selectedVerifications.length && !selectedVerifications.includes(post.author.verification)) return false;
    if (selectedGraduationYears.length && !selectedGraduationYears.includes(postGraduationYear(post))) return false;
    if (selectedPostTypes.length && !selectedPostTypes.includes(post.postType ?? 'normal')) return false;
    if (partnershipsOnly && !post.partnershipCompetition) return false;
    const searchableText = normalized(`${post.title ?? ''} ${post.body} ${post.author.name} ${post.author.subtitle}`);
    if (normalizedQuery && !normalizedQuery.split(/\s+/).every((term) => searchableText.includes(term))) return false;
    if (selectedUniversities.length) {
      const college = colleges.find((item) => item.id === post.universityId);
      const affiliation = normalized([
        post.universityId,
        college?.name,
        college?.shortName,
        college?.id,
        post.author.subtitle,
      ].filter(Boolean).join(' '));
      if (!selectedUniversities.some((name) => affiliation.includes(normalized(name)))) return false;
    }
    if (selectedMajors.length) {
      const authorStudyFields = normalized([
        post.author.subtitle,
        post.author.education,
        ...(post.author.interests ?? []),
      ].filter(Boolean).join(' '));
      const matchesMajor = selectedMajors.some((selection) => {
        const categoryMajors = colleges.flatMap((college) =>
          college.majorCategories.includes(selection)
            ? college.majors.filter((major) => major.category === selection).map((major) => major.name)
            : [],
        );
        const aliases = [
          selection,
          ...categoryMajors,
        ];
        return aliases.some((alias) => {
          const terms = normalized(alias).split(' ').filter((term) => !['b', 's', 'of', 'in', 'the', 'and'].includes(term));
          return terms.length > 0 && terms.every((term) => authorStudyFields.includes(term));
        });
      });
      if (!matchesMajor) return false;
    }
    return true;
  });
  const activeFilterCount = selectedAuthorFilters.length + selectedUniversities.length + selectedMajors.length + selectedGraduationYears.length + selectedVerifications.length + selectedPostTypes.length + Number(partnershipsOnly);

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,1fr)_300px]">
      <aside className="hidden space-y-4 lg:block">
        <div className="space-y-4">
          <ProfileSummary />
          <div className="rounded-xl bg-surface-container-low p-4">
            <p className="text-sm font-bold uppercase tracking-wide text-primary">{t('feed.credentialProtocol', 'Credential Protocol')}</p>
            <ul className="mt-3 space-y-2 text-xs text-on-surface-variant">
              {protocol.map(([dot, title, desc]) => (
                <li key={title} className="flex gap-2">
                  <span className={cx('mt-1 h-2 w-2 shrink-0 rounded-full', dot)} />
                  <span>
                    <b className="text-on-surface">{tr(title)}:</b> {tr(desc)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <section className="min-w-0 space-y-4">
        <div className="flex justify-end">
          <div ref={authorFilterRef} className="relative flex max-w-full flex-col items-end gap-2">
            <button
              type="button"
              onClick={() => setAuthorFilterOpen((open) => !open)}
              aria-haspopup="dialog"
              aria-expanded={authorFilterOpen}
              className={cx(
                'inline-flex min-h-10 items-center gap-2 rounded-lg border px-3 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary',
                activeFilterCount
                  ? 'border-secondary bg-secondary-fixed text-secondary'
                  : 'border-outline-variant bg-white text-on-surface-variant hover:bg-surface-container-low',
              )}
            >
              {tr('Posts from')}{activeFilterCount > 0 && ` (${activeFilterCount})`}
              <Icon name="expand_more" className="!text-[18px]" />
            </button>
            {(selectedAuthorFilters.length > 0 || selectedVerifications.length > 0 || selectedGraduationYears.length > 0 || selectedPostTypes.length > 0 || partnershipsOnly) && (
              <div className="flex max-w-full flex-wrap justify-end gap-1.5" aria-label={tr('Selected post filters')}>
                {selectedAuthorFilters.map((filter) => (
                  <span key={filter} className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed">
                    <span className="truncate">{authorFilters.find((option) => option.id === filter)?.label ?? filter}</span>
                    <button
                      type="button"
                      onClick={() => updateAuthorFilters((current) => current.filter((item) => item !== filter))}
                      aria-label={tr('Remove {p0} filter', { p0: authorFilters.find((option) => option.id === filter)?.label ?? filter })}
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                    >
                      <Icon name="close" className="!text-[13px]" />
                    </button>
                  </span>
                ))}
                {selectedVerifications.map((verification) => {
                  const option = verificationFilters.find((filter) => filter.id === verification);
                  return (
                    <span key={verification} className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed">
                      <span className="truncate">{option?.label ?? verification}</span>
                      <button type="button" onClick={() => setSelectedVerifications((current) => current.filter((item) => item !== verification))} aria-label={tr('Remove {p0} filter', { p0: option?.label ?? verification })} className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full hover:bg-white/70">
                        <Icon name="close" className="!text-[13px]" />
                      </button>
                    </span>
                  );
                })}
                {selectedGraduationYears.map((year) => (
                  <span key={year} className="inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed">
                    {tr('Class of {p0}', { p0: year })}
                    <button type="button" onClick={() => setSelectedGraduationYears((current) => current.filter((item) => item !== year))} aria-label={tr('Remove class of {p0} filter', { p0: year })} className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/70">
                      <Icon name="close" className="!text-[13px]" />
                    </button>
                  </span>
                ))}
                {selectedPostTypes.map((postType) => {
                  const label = postTypeFilters.find((filter) => filter.id === postType)?.label ?? postType;
                  return (
                    <span key={postType} className="inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed">
                      {label}
                      <button type="button" onClick={() => setSelectedPostTypes((current) => current.filter((item) => item !== postType))} aria-label={tr('Remove {p0} filter', { p0: label })} className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/70">
                        <Icon name="close" className="!text-[13px]" />
                      </button>
                    </span>
                  );
                })}
                {partnershipsOnly && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-secondary-fixed px-2.5 py-1 text-xs font-semibold text-on-secondary-fixed">
                    {tr('Competition partnerships')}
                    <button type="button" onClick={() => setPartnershipsOnly(false)} aria-label={tr('Remove competition partnerships filter')} className="inline-flex h-5 w-5 items-center justify-center rounded-full hover:bg-white/70">
                      <Icon name="close" className="!text-[13px]" />
                    </button>
                  </span>
                )}
              </div>
            )}
            {authorFilterOpen && (
              <div
                role="dialog"
                aria-label={tr('Filter posts')}
                className="absolute right-0 top-full z-40 mt-2 max-h-[80vh] w-[min(42rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-outline-variant/60 bg-white p-4 shadow-float"
              >
                <div className="flex items-center justify-between gap-3 border-b border-outline-variant/50 pb-3">
                  <div>
                    <h2 className="font-headline text-lg font-semibold text-primary">{t('feed.customizeYourFeed', 'Customize your feed')}</h2>
                    <p className="mt-0.5 text-xs text-on-surface-variant">{t('feed.chooseWhoAndWhatYou', 'Choose who and what you want to see.')}</p>
                  </div>
                  <button type="button" onClick={clearAllFilters} className="shrink-0 rounded-lg px-3 py-2 text-sm font-semibold text-secondary hover:bg-surface-container-low">{t('feed.clearAll', 'Clear all')}</button>
                </div>
                <div className="grid gap-3 pt-3 sm:grid-cols-2">
                  <fieldset className="rounded-xl border border-outline-variant/50 p-3">
                    <legend className="px-1 text-sm font-semibold text-primary">{t('feed.people', 'People')}</legend>
                    <div className="grid gap-1 sm:grid-cols-2">
                      {authorFilters.map((filter) => (
                        <label key={filter.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface-container-low">
                          <input
                            type="checkbox"
                            checked={selectedAuthorFilters.includes(filter.id)}
                            onChange={() => updateAuthorFilters((current) => current.includes(filter.id)
                              ? current.filter((item) => item !== filter.id)
                              : [...current, filter.id])}
                            className="h-4 w-4 accent-secondary"
                          />
                          {filter.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="rounded-xl border border-outline-variant/50 p-3">
                    <legend className="px-1 text-sm font-semibold text-primary">{tr('Post type')}</legend>
                    <div className="space-y-1">
                      {postTypeFilters.map((filter) => (
                        <label key={filter.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface-container-low">
                          <input
                            type="checkbox"
                            checked={selectedPostTypes.includes(filter.id)}
                            onChange={() => setSelectedPostTypes((current) => current.includes(filter.id)
                              ? current.filter((item) => item !== filter.id)
                              : [...current, filter.id])}
                            className="h-4 w-4 accent-secondary"
                          />
                          {filter.label}
                        </label>
                      ))}
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface-container-low">
                        <input
                          type="checkbox"
                          checked={partnershipsOnly}
                          onChange={(event) => setPartnershipsOnly(event.target.checked)}
                          className="h-4 w-4 accent-secondary"
                        />
                        {tr('Competition partnerships')}
                      </label>
                    </div>
                  </fieldset>

                  <fieldset className="rounded-xl border border-outline-variant/50 p-3">
                    <legend className="px-1 text-sm font-semibold text-primary">{t('feed.accountVerification', 'Account verification')}</legend>
                    <div className="space-y-1">
                      {verificationFilters.map((filter) => (
                        <label key={filter.id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface-container-low">
                          <input
                            type="checkbox"
                            checked={selectedVerifications.includes(filter.id)}
                            onChange={() => setSelectedVerifications((current) => current.includes(filter.id)
                              ? current.filter((item) => item !== filter.id)
                              : [...current, filter.id])}
                            className="h-4 w-4 accent-secondary"
                          />
                          {filter.label}
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="min-w-0 rounded-xl border border-outline-variant/50 p-3">
                    <legend className="px-1 text-sm font-semibold text-primary">{t('feed.universities', 'Universities')}</legend>
                    <input value={universitySearch} onChange={(event) => setUniversitySearch(event.target.value)} placeholder={tr('Search universities')} aria-label={tr('Search universities')} className="input !py-2 text-sm" />
                    <div className="mt-2 max-h-40 space-y-0.5 overflow-y-auto" aria-label={tr('University choices')}>
                      {visibleUniversities.map((name) => (
                        <label key={name} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-container-low">
                          <input type="checkbox" checked={selectedUniversities.includes(name)} onChange={() => setSelectedUniversities(selectedUniversities.includes(name) ? selectedUniversities.filter((item) => item !== name) : [...selectedUniversities, name])} className="h-4 w-4 accent-secondary" />
                          <span className="truncate">{tr(name)}</span>
                        </label>
                      ))}
                      {!visibleUniversities.length && <p className="px-2 py-3 text-xs text-on-surface-variant">{t('feed.noUniversitiesFound', 'No universities found.')}</p>}
                    </div>
                  </fieldset>

                  <fieldset className="min-w-0 rounded-xl border border-outline-variant/50 p-3">
                    <legend className="px-1 text-sm font-semibold text-primary">{t('feed.majors', 'Majors')}</legend>
                    <input value={majorSearch} onChange={(event) => setMajorSearch(event.target.value)} placeholder={tr('Search majors')} aria-label={tr('Search majors')} className="input !py-2 text-sm" />
                    <div className="mt-2 max-h-40 space-y-0.5 overflow-y-auto" aria-label={tr('Major choices')}>
                      {visibleMajors.map((name) => (
                        <label key={name} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-surface-container-low">
                          <input type="checkbox" checked={selectedMajors.includes(name)} onChange={() => setSelectedMajors(selectedMajors.includes(name) ? selectedMajors.filter((item) => item !== name) : [...selectedMajors, name])} className="h-4 w-4 accent-secondary" />
                          <span className="truncate">{tr(name)}</span>
                        </label>
                      ))}
                      {!visibleMajors.length && <p className="px-2 py-3 text-xs text-on-surface-variant">{t('feed.noMajorsFound', 'No majors found.')}</p>}
                    </div>
                  </fieldset>

                  <fieldset className="rounded-xl border border-outline-variant/50 p-3 sm:col-span-2">
                    <legend className="px-1 text-sm font-semibold text-primary">{t('feed.graduationYear', 'Graduation year')}</legend>
                    <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                      {graduationYearOptions.map((year) => (
                        <label key={year} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-surface-container-low">
                          <input
                            type="checkbox"
                            checked={selectedGraduationYears.includes(year)}
                            onChange={() => setSelectedGraduationYears((current) => current.includes(year)
                              ? current.filter((item) => item !== year)
                              : [...current, year])}
                            className="h-4 w-4 accent-secondary"
                          />
                          {tr('Class of {p0}', { p0: year })}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-outline-variant/50 pt-3">
                  <p className="text-xs text-on-surface-variant" aria-live="polite">{tr('{p0} posts match your filters', { p0: visible.length })}</p>
                  <button type="button" onClick={() => setAuthorFilterOpen(false)} className="btn-primary !px-4 !py-2 text-sm">{t('feed.done', 'Done')}</button>
                </div>
              </div>
            )}
          </div>
        </div>
        {(selectedUniversities.length > 0 || selectedMajors.length > 0) && (
          <div className="flex flex-wrap items-center gap-2" aria-label={tr('Selected feed filters')}>
            {selectedUniversities.map((name) => (
              <span key={name} className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed">
                <span className="truncate">{tr(name)}</span>
                <button
                  type="button"
                  onClick={() => removeUniversity(name)}
                  aria-label={tr('Remove {p0} university filter', { p0: name })}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                >
                  <Icon name="close" className="!text-[14px]" />
                </button>
              </span>
            ))}
            {selectedMajors.map((name) => (
              <span key={name} className="inline-flex max-w-full items-center gap-1 rounded-full bg-secondary-fixed px-3 py-1 text-xs font-semibold text-on-secondary-fixed">
                <span className="truncate">{tr(name)}</span>
                <button
                  type="button"
                  onClick={() => removeMajor(name)}
                  aria-label={tr('Remove {p0} major filter', { p0: tr(name) })}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary"
                >
                  <Icon name="close" className="!text-[14px]" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 lg:hidden">
          {channels.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setChannel(c.id)}
              className={cx('chip whitespace-nowrap', channel === c.id ? 'bg-secondary text-white' : 'bg-white text-on-surface-variant')}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: channel === c.id ? '#fff' : c.color }} />
              {tr(c.name)}
            </button>
          ))}
        </div>

        {visible.length === 0 && (
          <div className="card p-10 text-center text-sm text-on-surface-variant">{t('feed.noPostsFoundForYour', 'No posts found for your selected filters.')}</div>
        )}
        {visible.map((p, i) => (
          <div key={p.id} className="space-y-4">
            <PostCard post={p} />
            {/* Dar ekranlarda sağ kolon akışın içine girer. */}
            {i === 0 && (
              <div className="space-y-4 xl:hidden">
                <UpcomingEventsPanel />
              </div>
            )}
          </div>
        ))}
      </section>

      <aside className="hidden xl:block">
        <div className="space-y-4">
          <UpcomingEventsPanel />
        </div>
      </aside>
    </div>
  );
}
