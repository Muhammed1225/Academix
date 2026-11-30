import { api, ApiError } from './api';
import type { SocialNetworks } from './components/SocialNetworks';

export type PeopleRole = 'student' | 'prospective' | 'faculty' | 'mentor';
export type PeopleYear = '1' | '2' | '3' | '4' | '5+' | 'graduate';
export type PeopleDegreeLevel = 'bachelors' | 'masters' | 'phd' | 'other';
export type PeopleSort = 'best-match' | 'same-university' | 'same-major' | 'year-ascending' | 'recently-active' | 'name-ascending';

export interface PeopleFilters {
  roles: PeopleRole[];
  universities: string[];
  majors: string[];
  years: PeopleYear[];
  levels: PeopleDegreeLevel[];
  interests: string[];
  query: string;
  sort: PeopleSort;
  location: string;
  graduationYears: string[];
  intakeYears: string[];
  languages: string[];
  openToMessages: boolean;
  openToMentoring: boolean;
  verifiedOnly: boolean;
}

export interface PeoplePerson {
  id: string;
  name: string;
  avatar: string;
  profileFrame?: string;
  role: PeopleRole;
  universityId?: string;
  university?: string;
  universityShortName?: string;
  majorId?: string;
  major?: string;
  year?: number;
  programmeDurationYears?: number;
  graduatedYear?: number;
  degreeLevel?: PeopleDegreeLevel;
  title?: string;
  department?: string;
  sharedInterests: string[];
  socialNetworks?: SocialNetworks;
  location?: string;
  biography?: string;
  interests?: string[];
  connectionStatus?: 'none' | 'pending-sent' | 'pending-received' | 'connected';
  openToMessages: boolean;
  openToMentoring: boolean;
  verified: boolean;
}

export interface PeopleFacet {
  id: string;
  name?: string;
  shortName?: string;
  count: number;
}

export interface PeopleResponse {
  items: PeoplePerson[];
  total: number;
  nextCursor: string | null;
  facets: {
    universities: PeopleFacet[];
    majors: PeopleFacet[];
    years: PeopleFacet[];
  };
}

const universityAliases: Record<string, string[]> = {
  'baku-higher-oil-school-bhos': ['BHOS', 'BANM', 'Baku Higher Oil School'],
  'ada-university': ['ADA'],
};

export function peopleOptionId(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('en')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export function universitySearchKeywords(value: string) {
  return universityAliases[peopleOptionId(value)] ?? [];
}

export async function searchPeople(
  filters: PeopleFilters,
  _currentUserId: string,
  signal?: AbortSignal,
  cursor?: string,
): Promise<PeopleResponse> {
  const params = new URLSearchParams();
  for (const role of filters.roles) params.append('roles', role);
  for (const id of filters.universities) params.append('universities', id);
  for (const id of filters.majors) params.append('majors', id);
  for (const year of filters.years) params.append('years', year);
  for (const level of filters.levels) params.append('levels', level);
  for (const interest of filters.interests) params.append('interests', interest);
  for (const year of filters.graduationYears) params.append('graduationYears', year);
  for (const year of filters.intakeYears) params.append('intakeYears', year);
  for (const language of filters.languages) params.append('languages', language);
  if (filters.query.trim()) params.set('q', filters.query.trim());
  if (filters.location.trim()) params.set('location', filters.location.trim());
  if (filters.openToMessages) params.set('openToMessages', 'true');
  if (filters.openToMentoring) params.set('openToMentoring', 'true');
  if (filters.verifiedOnly) params.set('verified', 'true');
  params.set('sort', filters.sort);
  if (cursor) params.set('cursor', cursor);
  return api<PeopleResponse>(`/api/people?${params.toString()}`, { signal });
}

export async function getPublicPerson(id: string, _currentUserId: string, signal?: AbortSignal): Promise<PeoplePerson | null> {
  try {
    return await api<PeoplePerson>(`/api/people/${encodeURIComponent(id)}`, { signal });
  } catch (reason) {
    if (reason instanceof ApiError && reason.status === 404) return null;
    throw reason;
  }
}
