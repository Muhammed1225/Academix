import { api } from './api';
import { EXPERIENCE_API, type Experience, type ExperienceInput } from './data/experienceTypes';

const USE_EXPERIENCE_MOCK = true; // TODO: set false to use the backend when its endpoints are ready.
const mockExperiences = new Map<string, Experience[]>();
let mockId = 0;

function mockList(profileId: string) {
  return mockExperiences.get(profileId) ?? [];
}

function cloneExperience(experience: Experience): Experience {
  return { ...experience };
}

export async function listExperiences(
  profileId: string,
  options: { signal?: AbortSignal; includeProfileId?: boolean } = {},
): Promise<Experience[]> {
  if (USE_EXPERIENCE_MOCK) return mockList(profileId).map(cloneExperience);
  const params = new URLSearchParams();
  if (options.includeProfileId) params.set(EXPERIENCE_API.profileIdQueryParam, profileId);
  const query = params.toString();
  return api<Experience[]>(`${EXPERIENCE_API.collection}${query ? `?${query}` : ''}`, { signal: options.signal });
}

export async function createExperience(profileId: string, input: ExperienceInput): Promise<Experience> {
  if (USE_EXPERIENCE_MOCK) {
    const experience: Experience = {
      ...input,
      id: `mock-${Date.now()}-${mockId++}`,
      createdAt: new Date().toISOString(),
    };
    mockExperiences.set(profileId, [...mockList(profileId), experience]);
    return cloneExperience(experience);
  }
  return api<Experience>(EXPERIENCE_API.collection, { method: 'POST', body: input });
}

export async function updateExperience(
  profileId: string,
  id: string,
  input: ExperienceInput,
): Promise<Experience> {
  if (USE_EXPERIENCE_MOCK) {
    const current = mockList(profileId);
    const index = current.findIndex((experience) => experience.id === id);
    if (index < 0) throw new Error('Experience not found.');
    const updated = { ...current[index], ...input };
    const next = [...current];
    next[index] = updated;
    mockExperiences.set(profileId, next);
    return cloneExperience(updated);
  }
  return api<Experience>(EXPERIENCE_API.item(id), { method: 'PUT', body: input });
}

export async function deleteExperience(profileId: string, id: string): Promise<void> {
  if (USE_EXPERIENCE_MOCK) {
    const current = mockList(profileId);
    if (!current.some((experience) => experience.id === id)) throw new Error('Experience not found.');
    mockExperiences.set(profileId, current.filter((experience) => experience.id !== id));
    return;
  }
  await api<void>(EXPERIENCE_API.item(id), { method: 'DELETE' });
}
