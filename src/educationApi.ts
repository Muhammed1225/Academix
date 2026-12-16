import { api } from './api';
import { EDUCATION_API, type Education, type EducationInput } from './data/experienceTypes';

const USE_EDUCATION_MOCK = true; // TODO: set false to use the backend when its endpoints are ready.
const mockEducations = new Map<string, Education[]>();
let mockId = 0;

function mockList(profileId: string) {
  return mockEducations.get(profileId) ?? [];
}

function cloneEducation(education: Education): Education {
  return { ...education };
}

export async function listEducations(
  profileId: string,
  options: { signal?: AbortSignal; includeProfileId?: boolean } = {},
): Promise<Education[]> {
  if (USE_EDUCATION_MOCK) return mockList(profileId).map(cloneEducation);
  const params = new URLSearchParams();
  if (options.includeProfileId) params.set(EDUCATION_API.profileIdQueryParam, profileId);
  const query = params.toString();
  return api<Education[]>(`${EDUCATION_API.collection}${query ? `?${query}` : ''}`, { signal: options.signal });
}

export async function createEducation(profileId: string, input: EducationInput): Promise<Education> {
  if (USE_EDUCATION_MOCK) {
    const education: Education = {
      ...input,
      id: `mock-${Date.now()}-${mockId++}`,
      createdAt: new Date().toISOString(),
    };
    mockEducations.set(profileId, [...mockList(profileId), education]);
    return cloneEducation(education);
  }
  return api<Education>(EDUCATION_API.collection, { method: 'POST', body: input });
}

export async function updateEducation(
  profileId: string,
  id: string,
  input: EducationInput,
): Promise<Education> {
  if (USE_EDUCATION_MOCK) {
    const current = mockList(profileId);
    const index = current.findIndex((education) => education.id === id);
    if (index < 0) throw new Error('Education entry not found.');
    const updated = { ...current[index], ...input };
    const next = [...current];
    next[index] = updated;
    mockEducations.set(profileId, next);
    return cloneEducation(updated);
  }
  return api<Education>(EDUCATION_API.item(id), { method: 'PUT', body: input });
}

export async function deleteEducation(profileId: string, id: string): Promise<void> {
  if (USE_EDUCATION_MOCK) {
    const current = mockList(profileId);
    if (!current.some((education) => education.id === id)) throw new Error('Education entry not found.');
    mockEducations.set(profileId, current.filter((education) => education.id !== id));
    return;
  }
  await api<void>(EDUCATION_API.item(id), { method: 'DELETE' });
}
