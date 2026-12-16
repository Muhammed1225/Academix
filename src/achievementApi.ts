import { api } from './api';
import { ACHIEVEMENT_API, type Achievement, type AchievementInput } from './data/experienceTypes';

const USE_ACHIEVEMENT_MOCK = true; // TODO: set false to use the backend when its endpoints are ready.
const mockAchievements = new Map<string, Achievement[]>();
let mockId = 0;

function mockList(profileId: string) {
  return mockAchievements.get(profileId) ?? [];
}

function cloneAchievement(achievement: Achievement): Achievement {
  return { ...achievement };
}

export async function listAchievements(
  profileId: string,
  options: { signal?: AbortSignal; includeProfileId?: boolean } = {},
): Promise<Achievement[]> {
  if (USE_ACHIEVEMENT_MOCK) return mockList(profileId).map(cloneAchievement);
  const params = new URLSearchParams();
  if (options.includeProfileId) params.set(ACHIEVEMENT_API.profileIdQueryParam, profileId);
  const query = params.toString();
  return api<Achievement[]>(`${ACHIEVEMENT_API.collection}${query ? `?${query}` : ''}`, { signal: options.signal });
}

export async function createAchievement(profileId: string, input: AchievementInput): Promise<Achievement> {
  if (USE_ACHIEVEMENT_MOCK) {
    if (input.type === 'EXAM_SCORE' && mockList(profileId).some((achievement) => achievement.type === 'EXAM_SCORE')) {
      throw new Error('An exam score already exists for this profile.');
    }
    const achievement: Achievement = {
      ...input,
      id: `mock-${Date.now()}-${mockId++}`,
      createdAt: new Date().toISOString(),
    };
    mockAchievements.set(profileId, [...mockList(profileId), achievement]);
    return cloneAchievement(achievement);
  }
  return api<Achievement>(ACHIEVEMENT_API.collection, { method: 'POST', body: input });
}

export async function updateAchievement(
  profileId: string,
  id: string,
  input: AchievementInput,
): Promise<Achievement> {
  if (USE_ACHIEVEMENT_MOCK) {
    const current = mockList(profileId);
    const index = current.findIndex((achievement) => achievement.id === id);
    if (index < 0) throw new Error('Achievement not found.');
    const updated = { ...current[index], ...input };
    const next = [...current];
    next[index] = updated;
    mockAchievements.set(profileId, next);
    return cloneAchievement(updated);
  }
  return api<Achievement>(ACHIEVEMENT_API.item(id), { method: 'PUT', body: input });
}

export async function deleteAchievement(profileId: string, id: string): Promise<void> {
  if (USE_ACHIEVEMENT_MOCK) {
    const current = mockList(profileId);
    if (!current.some((achievement) => achievement.id === id)) throw new Error('Achievement not found.');
    mockAchievements.set(profileId, current.filter((achievement) => achievement.id !== id));
    return;
  }
  await api<void>(ACHIEVEMENT_API.item(id), { method: 'DELETE' });
}
