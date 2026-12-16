export type EmploymentType = 'Full-time' | 'Part-time' | 'Internship' | 'Freelance';

export interface Experience {
  id: string;
  title: string;
  company: string;
  employmentType: EmploymentType | null;
  startMonth: number;
  startYear: number;
  endMonth: number | null;
  endYear: number | null;
  isCurrent: boolean;
  description: string;
  createdAt: string;
}

export type ExperienceInput = Omit<Experience, 'id' | 'createdAt'>;

export const EXPERIENCE_API = {
  collection: '/api/profile/experiences',
  item: (id: string) => `/api/profile/experiences/${encodeURIComponent(id)}`,
  profileIdQueryParam: 'profileId',
} as const;

export type EducationDegree = 'High school' | "Bachelor's" | "Master's" | 'PhD' | 'Other';

export interface Education {
  id: string;
  school: string;
  degree: EducationDegree | null;
  fieldOfStudy: string;
  startYear: number;
  endYear: number | null;
  isCurrent: boolean;
  createdAt: string;
}

export type EducationInput = Omit<Education, 'id' | 'createdAt'>;

export const EDUCATION_API = {
  collection: '/api/profile/educations',
  item: (id: string) => `/api/profile/educations/${encodeURIComponent(id)}`,
  profileIdQueryParam: 'profileId',
} as const;

export type AchievementType = 'OLYMPIAD' | 'COMPETITION' | 'CERTIFICATE' | 'EXAM_SCORE';
export type AchievementLevel = 'School' | 'City/Regional' | 'National' | 'International';
export type AchievementResult = '1st place' | '2nd place' | '3rd place' | 'Finalist' | 'Participant' | 'Other';

export interface Achievement {
  id: string;
  type: AchievementType;
  title: string;
  issuer: string | null;
  level: AchievementLevel | null;
  result: AchievementResult | null;
  year: number;
  description: string | null;
  credentialUrl: string | null;
  graduationScore: number | null;
  admissionScore: number | null;
  createdAt: string;
}

export type AchievementInput = Omit<Achievement, 'id' | 'createdAt'>;

export const ACHIEVEMENT_API = {
  collection: '/api/profile/achievements',
  item: (id: string) => `/api/profile/achievements/${encodeURIComponent(id)}`,
  profileIdQueryParam: 'profileId',
} as const;

export type VolunteerCause = 'Education' | 'Environment' | 'Health' | 'Community' | 'Animals' | 'Other';

export interface Volunteering {
  id: string;
  role: string;
  organization: string;
  cause: VolunteerCause | null;
  startYear: number;
  endYear: number | null;
  isCurrent: boolean;
  description: string | null;
  createdAt: string;
}

export type VolunteeringInput = Omit<Volunteering, 'id' | 'createdAt'>;

export const VOLUNTEERING_API = {
  collection: '/api/profile/volunteering',
  item: (id: string) => `/api/profile/volunteering/${encodeURIComponent(id)}`,
  profileIdQueryParam: 'profileId',
} as const;
