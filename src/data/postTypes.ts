import { universityOptionId } from './educationOptions';
import type { College, Post } from './types';

type AnsweringUser = {
  id: string;
  role: 'scholar' | 'prospective' | 'faculty' | 'mentor';
  university?: string;
  universityId?: string;
} | null;

/** Students, alumni and faculty of a question's university may answer it, except the person who asked. */
export function canAnswerQuestion(user: AnsweringUser, question: Post, colleges: College[]) {
  if (!user || question.postType !== 'question' ||
    (user.role !== 'scholar' && user.role !== 'faculty') ||
    question.mine || (question.authorUserId ?? question.author.id) === user.id ||
    !question.universityId) return false;

  const college = colleges.find((item) => item.id === question.universityId);
  if (!college) return false;

  const userUniversityIds = [user.universityId, universityOptionId(user.university ?? '')].filter((id): id is string => Boolean(id));
  const questionUniversityIds = [question.universityId, universityOptionId(college.name)].filter((id): id is string => Boolean(id));
  return userUniversityIds.some((id) => questionUniversityIds.includes(id));
}
