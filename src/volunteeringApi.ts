import { api } from './api';
import { VOLUNTEERING_API, type Volunteering, type VolunteeringInput } from './data/experienceTypes';

const USE_VOLUNTEERING_MOCK = true; // TODO: set false to use the backend when its endpoints are ready.
const mockVolunteering = new Map<string, Volunteering[]>();
let mockId = 0;

function mockList(profileId: string) {
  return mockVolunteering.get(profileId) ?? [];
}

function cloneVolunteering(entry: Volunteering): Volunteering {
  return { ...entry };
}

export async function listVolunteering(
  profileId: string,
  options: { signal?: AbortSignal; includeProfileId?: boolean } = {},
): Promise<Volunteering[]> {
  if (USE_VOLUNTEERING_MOCK) return mockList(profileId).map(cloneVolunteering);
  const params = new URLSearchParams();
  if (options.includeProfileId) params.set(VOLUNTEERING_API.profileIdQueryParam, profileId);
  const query = params.toString();
  return api<Volunteering[]>(`${VOLUNTEERING_API.collection}${query ? `?${query}` : ''}`, { signal: options.signal });
}

export async function createVolunteering(profileId: string, input: VolunteeringInput): Promise<Volunteering> {
  if (USE_VOLUNTEERING_MOCK) {
    const entry: Volunteering = {
      ...input,
      id: `mock-${Date.now()}-${mockId++}`,
      createdAt: new Date().toISOString(),
    };
    mockVolunteering.set(profileId, [...mockList(profileId), entry]);
    return cloneVolunteering(entry);
  }
  return api<Volunteering>(VOLUNTEERING_API.collection, { method: 'POST', body: input });
}

export async function updateVolunteering(
  profileId: string,
  id: string,
  input: VolunteeringInput,
): Promise<Volunteering> {
  if (USE_VOLUNTEERING_MOCK) {
    const current = mockList(profileId);
    const index = current.findIndex((entry) => entry.id === id);
    if (index < 0) throw new Error('Volunteering entry not found.');
    const updated = { ...current[index], ...input };
    const next = [...current];
    next[index] = updated;
    mockVolunteering.set(profileId, next);
    return cloneVolunteering(updated);
  }
  return api<Volunteering>(VOLUNTEERING_API.item(id), { method: 'PUT', body: input });
}

export async function deleteVolunteering(profileId: string, id: string): Promise<void> {
  if (USE_VOLUNTEERING_MOCK) {
    const current = mockList(profileId);
    if (!current.some((entry) => entry.id === id)) throw new Error('Volunteering entry not found.');
    mockVolunteering.set(profileId, current.filter((entry) => entry.id !== id));
    return;
  }
  await api<void>(VOLUNTEERING_API.item(id), { method: 'DELETE' });
}
