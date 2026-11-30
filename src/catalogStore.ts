import { useEffect, useState } from 'react';
import { create } from 'zustand';

import { api, timeAgo } from './api';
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
    date: new Date(review.date).toLocaleDateString(undefined, { month: 'short', day: '2-digit', year: 'numeric' }),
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
    set({ colleges: colleges.filter((college): college is ApiCollege => college !== null).map(toCollege), collegesLoaded: true });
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
