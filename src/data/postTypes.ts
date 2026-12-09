import { colleges } from './mock';
import { universityOptionId } from './educationOptions';
import type { Post } from './types';

type AnsweringUser = {
  id: string;
  role: 'scholar' | 'prospective' | 'faculty' | 'mentor';
  university?: string;
  universityId?: string;
} | null;

export function canAnswerQuestion(user: AnsweringUser, question: Post) {
  if (!user || question.postType !== 'question' ||
    (user.role !== 'scholar' && user.role !== 'faculty') ||
    (question.authorUserId ?? question.author.id) === user.id ||
    !question.universityId) return false;

  const college = colleges.find((item) => item.id === question.universityId);
  if (!college) return false;

  const userUniversityIds = [user.universityId, universityOptionId(user.university ?? '')].filter((id): id is string => Boolean(id));
  const questionUniversityIds = [question.universityId, universityOptionId(college.name)].filter((id): id is string => Boolean(id));
  return userUniversityIds.some((id) => questionUniversityIds.includes(id));
}
