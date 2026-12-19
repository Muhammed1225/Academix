import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { api, timeAgo } from './api';
import { formatDate } from './i18n';
import { toPost, type ApiPost, type Channel } from './contentService';
import { eventFilterMetadata } from './data/eventFilterMetadata';
import type { College, Discussion, Event, Major, Mentor, MentorProfile, Review } from './data/types';

const loadEvents = async () =>
  (await api<Event[]>('/api/events')).map((event) => ({ ...event, filterMetadata: event.filterMetadata ?? eventFilterMetadata[event.id] }));

/** Mentor card in the directory (frontend type Mentor plus directory details). */
export interface DirectoryMentor extends Mentor {
  userId?: string;
  collegeId?: string;
  university: string;
  major: string;
  field: string;
  bio: string;
  verified: boolean;
}

interface ApiMentorCard {
  id: string;
  userId?: string;
  name: string;
  role: Mentor['role'];
  avatar?: string;
  rating: number;
  reviews: number;
  collegeId?: string;
  university: string;
  college?: string;
  collegeShort?: string;
  program?: string;
  major: string;
  field: string;
  tags: string[];
  quote?: string;
  bio: string;
  responseTime?: string;
  coursesOffered: number;
  followers: number;
  verified: boolean;
  socialNetworks?: Mentor['socialNetworks'];
}

interface ApiDiscussion {
  id: number;
  votes: number;
  dislikes: number;
  myVote: number;
  tags: string[];
  askedBy: string;
  question: string;
  answerer?: string;
  answererRole?: string;
  answeredAt?: string;
  answer?: string;
  answers: number;
  accuracy?: number;
  createdAt: string;
}

type ApiCollege = Omit<College, 'mentors' | 'discussions' | 'majors'> & {
  universityId?: string;
  mentors: ApiMentorCard[];
  discussions: ApiDiscussion[];
  majors: Major[];
  saved: boolean;
};

export interface ApiReview {
  id: number;
  name: string;
  avatar?: string;
  badge?: string;
  role?: string;
  text: string;
  rating?: number;
  date: string;
  helpful: number;
}

const adaBiography = 'Bakı şəhərində (Əhməd bəy Ağaoğlu küçəsi 61, "Dədə Qorqud" parkının yaxınlığında) yerləşən dövlət ali təhsil müəssisəsidir. 6 mart 2006-cı ildə Azərbaycan Diplomatik Akademiyası kimi təsis edilib, 13 yanvar 2014-cü ildə isə Azərbaycan İnformasiya Texnologiyaları Universiteti ilə birləşdirilərək ADA Universiteti yaradılıb. Rektoru Hafiz Paşayevdir. 2009-cu ildən magistratura, 2011-ci ildən isə bakalavriat pilləsi üzrə təhsil verir. Universitetin nəzdində müxtəlif institut və fakültələr, eləcə də 2022/2023-cü tədris ilindən fəaliyyət göstərən Qazax Mərkəzi mövcuddur.';

const adaCollegeFallback: ApiCollege = {
  id: 'ada-university',
  name: 'ADA University',
  shortName: 'ADA',
  universityId: 'ada-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 2006',
  kind: 'Public university',
  heroImage: '/images/ada-banner.jpg',
  description: adaBiography,
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Əhməd bəy Ağaoğlu küçəsi 61',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

const atuBiography = 'Azərbaycanın tibb profilli ali təhsil müəssisəsidir. Tarixi 1919-ci ildə Bakı Dövlət Universitetinin tibb fakültəsinin yaradılması ilə başlayıb, 1930-cu ilin iyununda müstəqil tibb institutuna çevrilib. İkinci Dünya müharibəsi illərində (1941–1944) dərsləri bir gün belə dayandırmadan 2082 həkim hazırlayıb. 1957-ci ildə instituta görkəmli ictimai xadim, həkim və yazıçı Nəriman Nərimanovun adı verilib. 1991-ci ilin fevralında ona universitet statusu təqdim olunub.';

const atuCollegeFallback: ApiCollege = {
  id: 'azerbaijan-medical-university',
  name: 'Azərbaycan Tibb Universiteti',
  shortName: 'ATU',
  universityId: 'azerbaijan-medical-university',
  location: 'Bakı, Azərbaycan',
  founded: 'Founded 1919',
  kind: 'Public university',
  heroImage: '/images/atu-banner.jpg',
  description: atuBiography,
  mentorCount: 0,
  questionCount: 0,
  majorCount: 0,
  address: 'Bakı, Azərbaycan',
  stats: [],
  mentors: [],
  discussions: [],
  deadlines: [],
  checklist: [],
  salaries: [],
  employers: [],
  similar: [],
  majorCategories: [],
  majors: [],
  saved: false,
};

type ApiMentorProfile = Omit<MentorProfile, 'posts' | 'reviews'> & {
  userId?: string;
  collegeId?: string;
  posts: ApiPost[];
  reviews: ApiReview[];
  following: boolean;
  followers: number;
};

export function toMentor(card: ApiMentorCard): DirectoryMentor {
  return {
    id: card.id,
    ...(card.userId ? { userId: card.userId } : {}),
    ...(card.collegeId ? { collegeId: card.collegeId } : {}),
    name: card.name,
    role: card.role,
    avatar: card.avatar ?? '',
    rating: card.rating,
    reviews: card.reviews,
    college: card.college ?? card.university,
    collegeShort: card.collegeShort ?? card.university,
    program: card.program ?? card.field,
    tags: card.tags,
    quote: card.quote ?? card.bio,
    responseTime: card.responseTime ?? '—',
    coursesOffered: card.coursesOffered,
    followers: card.followers,
    major: card.major,
    ...(card.socialNetworks ? { socialNetworks: card.socialNetworks } : {}),
    university: card.university,
    field: card.field,
    bio: card.bio,
    verified: card.verified,
  };
}

function toDiscussion(discussion: ApiDiscussion): Discussion & { id: number; myVote: number } {
  return {
    id: discussion.id,
    votes: discussion.votes,
    dislikes: discussion.dislikes,
    myVote: discussion.myVote,
    tags: discussion.tags,
    askedBy: discussion.askedBy,
    question: discussion.question,
    answerer: discussion.answerer ?? '',
    answererRole: discussion.answererRole ?? '',
    answeredAgo: timeAgo(discussion.answeredAt),
    answer: discussion.answer ?? '',
    answers: discussion.answers,
    accuracy: discussion.accuracy ?? 0,
  };
}

function toCollege(college: ApiCollege): College {
  return {
    ...college,
    stats: college.stats ?? [],
    deadlines: college.deadlines ?? [],
    checklist: college.checklist ?? [],
    salaries: college.salaries ?? [],
    employers: college.employers ?? [],
    similar: college.similar ?? [],
    majorCategories: college.majorCategories ?? [],
    mentors: college.mentors.map(toMentor),
    discussions: college.discussions.map(toDiscussion),
    majors: college.majors,
  };
}

export function toReview(review: ApiReview): Review {
  return {
    name: review.name,
    avatar: review.avatar ?? '',
    badge: review.badge ?? '',
    role: review.role ?? '',
    text: review.text,
    date: formatDate(review.date),
    helpful: review.helpful,
  };
}

export function toMentorProfile(profile: ApiMentorProfile): MentorProfile & { userId?: string; following: boolean; followers: number } {
  return {
    ...profile,
    about: profile.about ?? [],
    wishIKnew: profile.wishIKnew ?? [],
    tracks: profile.tracks ?? [],
    journey: profile.journey ?? [],
    workshops: profile.workshops ?? [],
    ratingBreakdown: profile.ratingBreakdown ?? [0, 0, 0, 0, 0],
    posts: profile.posts.map(toPost),
    reviews: profile.reviews.map(toReview),
  };
}

interface CatalogState {
  colleges: College[];
  mentors: DirectoryMentor[];
  channels: Channel[];
  events: Event[];
  forums: string[];
  loaded: boolean;
  collegesLoaded: boolean;
  load: () => Promise<void>;
  reloadColleges: () => Promise<void>;
  /** Re-reads the events (attending counts, the viewer's applications). */
  reloadEvents: () => Promise<void>;
}

/** Universities, mentors, channels, events and forums from the API (shared by every page). */
export const useCatalog = create<CatalogState>((set, get) => ({
  colleges: [],
  mentors: [],
  channels: [],
  events: [],
  forums: [],
  loaded: false,
  collegesLoaded: false,

  load: async () => {
    if (get().loaded) return;
    set({ loaded: true });
    const [mentors, channels, events, catalog] = await Promise.all([
      api<ApiMentorCard[]>('/api/mentors').catch(() => []),
      api<Channel[]>('/api/channels').catch(() => []),
      loadEvents().catch(() => []),
      api<{ forums: string[] }>('/api/catalog').catch(() => ({ forums: [] })),
    ]);
    set({ mentors: mentors.map(toMentor), channels, events, forums: catalog.forums });
    await get().reloadColleges();
  },

  reloadColleges: async () => {
    const list = await api<{ id: string }[]>('/api/colleges').catch(() => []);
    const colleges = await Promise.all(list.map((item) => api<ApiCollege>(`/api/colleges/${encodeURIComponent(item.id)}`).catch(() => null)));
    const apiColleges = colleges.filter((college): college is ApiCollege => college !== null);
    const adaApiIndex = apiColleges.findIndex((college) =>
      college.id === adaCollegeFallback.id
      || college.universityId === adaCollegeFallback.universityId
      || college.name?.toLocaleLowerCase('en') === 'ada university',
    );
    const adaApiCollege = adaApiIndex >= 0 ? apiColleges[adaApiIndex] : undefined;
    const adaCollege = adaApiCollege
      ? { ...adaApiCollege, heroImage: adaCollegeFallback.heroImage, description: adaCollegeFallback.description }
      : adaCollegeFallback;
    const atuApiIndex = apiColleges.findIndex((college) =>
      college.id === atuCollegeFallback.id
      || college.universityId === atuCollegeFallback.universityId
      || college.name?.toLocaleLowerCase('en') === 'azerbaijan medical university',
    );
    const atuApiCollege = atuApiIndex >= 0 ? apiColleges[atuApiIndex] : undefined;
    const atuCollege = atuApiCollege
      ? {
          ...atuApiCollege,
          name: atuCollegeFallback.name,
          shortName: atuCollegeFallback.shortName,
          heroImage: atuCollegeFallback.heroImage,
          description: atuCollegeFallback.description,
        }
      : atuCollegeFallback;
    const excludedIndexes = new Set([adaApiIndex, atuApiIndex].filter((index) => index >= 0));
    const otherApiColleges = apiColleges.filter((_, index) => !excludedIndexes.has(index));
    set({
      colleges: [...otherApiColleges, adaCollege, atuCollege].map(toCollege),
      collegesLoaded: true,
    });
  },

  reloadEvents: async () => {
    const events = await loadEvents().catch(() => null);
    if (events) set({ events });
  },
}));

export const useColleges = () => useCatalog((state) => state.colleges);
export const useCollegesLoaded = () => useCatalog((state) => state.collegesLoaded);
export const useMentorDirectory = () => useCatalog((state) => state.mentors);

/** One mentor profile, loaded on demand. `undefined` while loading, `null` when not found. */
export function useMentorProfile(mentorId: string | undefined) {
  const [profile, setProfile] = useState<ReturnType<typeof toMentorProfile> | null | undefined>(undefined);
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!mentorId) {
      setProfile(null);
      return;
    }
    let active = true;
    api<ApiMentorProfile>(`/api/mentors/${encodeURIComponent(mentorId)}`)
      .then((result) => { if (active) setProfile(toMentorProfile(result)); })
      .catch(() => { if (active) setProfile(null); });
    return () => { active = false; };
  }, [mentorId, version]);
  return { profile, reload: () => setVersion((value) => value + 1) };
}
