import { api } from '../api';
import { tr } from '../i18n';

export const professionGroups = ['Group I', 'Group II', 'Group III', 'Group IV', 'Group V'] as const;

export type ProfessionGroup = (typeof professionGroups)[number];
export type ExaminationLanguage = 'az' | 'ru';
export type ExamSection = 'graduation' | 'admission';
export type AdmissionSubgroup = 'RK' | 'RI' | 'DT' | 'TC';
export type AdmissionSubjectScore = {
  id: string;
  subject: string;
  score: number;
  coefficient: number;
};

export interface SubjectRule {
  id: string;
  label: (language: ExaminationLanguage) => string;
  maximum: 100;
  coefficient: 1 | 1.5;
}

export interface ProfessionGroupRule {
  group: ProfessionGroup;
  subgroups: { id: AdmissionSubgroup; label: string }[];
  graduationSubjects: SubjectRule[];
  admissionSubjects: (subgroup?: AdmissionSubgroup, language?: ExaminationLanguage) => SubjectRule[];
  admissionNote?: string;
  aptitudeRequirements: never[];
}

const languageSubject: SubjectRule = {
  id: 'language',
  label: (language) => tr(language === 'ru' ? 'Russian language' : 'Azerbaijani language'),
  maximum: 100,
  coefficient: 1,
};
const fixedSubject = (id: string, label: string, coefficient: 1 | 1.5 = 1): SubjectRule => ({
  id,
  label: () => tr(label),
  maximum: 100,
  coefficient,
});

export const admissionRules = {
  source: 'https://dim.gov.az/az/fealiyyet/qebul-ve-imtahanlar/bakalavriat',
  verifiedOn: '2026-10-26',
  academicYear: '2026',
  graduationMaximum: 300,
  admissionMaximum: 400,
  graduationSubjects: [
    languageSubject,
    fixedSubject('foreign-language', 'Foreign language'),
    fixedSubject('graduation-mathematics', 'Mathematics'),
  ] satisfies SubjectRule[],
  groups: {
    'Group I': {
      group: 'Group I',
      subgroups: [
        { id: 'RK', label: 'RK — Mathematics & Chemistry' },
        { id: 'RI', label: 'Rİ — Mathematics & Informatics' },
      ],
      graduationSubjects: [] as SubjectRule[],
      admissionSubjects: (subgroup?: AdmissionSubgroup) => [
        fixedSubject('mathematics', 'Mathematics', 1.5),
        fixedSubject('physics', 'Physics', 1.5),
        fixedSubject(subgroup === 'RI' ? 'informatics' : 'chemistry', subgroup === 'RI' ? 'Informatics' : 'Chemistry'),
      ],
      aptitudeRequirements: [],
    },
    'Group II': {
      group: 'Group II',
      subgroups: [],
      graduationSubjects: [] as SubjectRule[],
      admissionSubjects: () => [
        fixedSubject('mathematics', 'Mathematics', 1.5),
        fixedSubject('geography', 'Geography', 1.5),
        fixedSubject('history', 'History'),
      ],
      aptitudeRequirements: [],
    },
    'Group III': {
      group: 'Group III',
      subgroups: [
        { id: 'DT', label: 'DT — Language & History' },
        { id: 'TC', label: 'TC — History & Geography' },
      ],
      graduationSubjects: [] as SubjectRule[],
      admissionSubjects: (subgroup?: AdmissionSubgroup, language: ExaminationLanguage = 'az') => [
        { ...languageSubject, label: () => tr(language === 'ru' ? 'Russian language' : 'Azerbaijani language'), coefficient: 1.5 },
        fixedSubject('history', 'History', 1.5),
        fixedSubject(subgroup === 'TC' ? 'geography' : 'literature', subgroup === 'TC' ? 'Geography' : 'Literature'),
      ],
      aptitudeRequirements: [],
    },
    'Group IV': {
      group: 'Group IV',
      subgroups: [],
      graduationSubjects: [] as SubjectRule[],
      admissionSubjects: () => [
        fixedSubject('biology', 'Biology', 1.5),
        fixedSubject('chemistry', 'Chemistry', 1.5),
        fixedSubject('physics', 'Physics'),
      ],
      aptitudeRequirements: [],
    },
    'Group V': {
      group: 'Group V',
      subgroups: [],
      graduationSubjects: [] as SubjectRule[],
      admissionSubjects: () => [],
      admissionNote: 'Group V candidates compete using their first-stage graduation examination results; no second-stage admission examination is required.',
      aptitudeRequirements: [],
    },
  } satisfies Record<ProfessionGroup, ProfessionGroupRule>,
} as const;

export function getAdmissionRule(group: ProfessionGroup): ProfessionGroupRule {
  return admissionRules.groups[group];
}

export function getAdmissionSubjects(
  group: ProfessionGroup,
  subgroup?: AdmissionSubgroup,
  language: ExaminationLanguage = 'az',
) {
  return getAdmissionRule(group).admissionSubjects(subgroup, language);
}

export function calculateSubjectTotal(scores: Record<string, string>, subjects: SubjectRule[]) {
  if (!subjects.length || subjects.some(({ id, maximum }) =>
    !/^\d+$/.test(scores[id] ?? '') || Number(scores[id]) > maximum,
  )) return null;
  return subjects.reduce((total, subject) => total + Number(scores[subject.id]) * subject.coefficient, 0);
}

export interface AdmissionPredictionRequest {
  professionGroup: ProfessionGroup;
  subgroup?: AdmissionSubgroup;
  examinationLanguage: ExaminationLanguage;
  university?: string;
  profession?: string;
  graduationExamScore: number;
  admissionExamScore: number;
  subjectScores: Record<ExamSection, AdmissionSubjectScore[]>;
}

/**
 * Admission chance from last year's DIM passing score only:
 *   P = 1 / (1 + e^(−k·(S − C))) × 100%,   C = C_last year + b
 * k = 0.08 (±20–30 points around the passing score matter a lot on the 700-point scale);
 * b = 5 for popular programmes (state-funded passing score of 600 or more), 0 otherwise.
 * The backend applies the same constants (academix.admission.*).
 */
export const ADMISSION_SENSITIVITY = 0.08;
export const POPULAR_PASSING_SCORE = 600;
export const POPULAR_RISK_MARGIN = 5;

export function admissionRiskMargin(stateScore?: number | null) {
  return stateScore != null && stateScore >= POPULAR_PASSING_SCORE ? POPULAR_RISK_MARGIN : 0;
}

/** C_estimated = C_last year + b, rounded to one decimal. */
export function estimatedCutoff(passingScore: number, stateScore?: number | null) {
  return Math.round((passingScore + admissionRiskMargin(stateScore)) * 10) / 10;
}

/** P(admission) in percent, rounded to one decimal. */
export function admissionChance(totalScore: number, cutoff: number, sensitivity = ADMISSION_SENSITIVITY) {
  return Math.round(1000 / (1 + Math.exp(-sensitivity * (totalScore - cutoff)))) / 10;
}

/** Official passing scores of one programme (GET /api/admissions/programs). */
export interface AdmissionProgram {
  code: string;
  year: number;
  professionGroup: ProfessionGroup;
  university: string;
  universityAz: string;
  name: string;
  profession?: string;
  studyForm: 'full-time' | 'part-time';
  stateScore?: number;
  paidScore?: number;
  popular: boolean;
  riskMargin: number;
  estimatedStateCutoff?: number;
  estimatedPaidCutoff?: number;
}

export function loadAdmissionPrograms(university?: string) {
  return api<AdmissionProgram[]>(`/api/admissions/programs${university ? `?university=${encodeURIComponent(university)}` : ''}`);
}

export interface AdmissionPlaces {
  passingScore: number;
  estimatedCutoff: number;
  probability: number;
}

export interface AdmissionProgramResult {
  university: string;
  profession: string;
  majorId?: string;
  /** Percent (0–100): state-funded places, or paid places when there were no state-funded ones. */
  estimatedProbability?: number;
  historicalAdmissionScore?: { year: number; score: number };
  professionGroup?: ProfessionGroup;
  studyForm?: 'full-time' | 'part-time';
  englishProfession?: string;
  statePlaces?: AdmissionPlaces;
  paidPlaces?: AdmissionPlaces;
  popular?: boolean;
  riskMargin?: number;
}

export interface AdmissionPredictionResult {
  year?: number;
  sensitivity?: number;
  programs: AdmissionProgramResult[];
}

export type AdmissionPredictor = (
  request: AdmissionPredictionRequest,
) => Promise<AdmissionPredictionResult | null>;

/** Estimates admission chances from historical scores (POST /api/admissions/predict). */
export async function predictAdmission(
  request: AdmissionPredictionRequest,
): Promise<AdmissionPredictionResult | null> {
  const result = await api<AdmissionPredictionResult>('/api/admissions/predict', {
    method: 'POST',
    body: {
      ...request,
      subjectScores: {
        graduation: request.subjectScores.graduation.map((subject) => ({ ...subject, coefficient: String(subject.coefficient) })),
        admission: request.subjectScores.admission.map((subject) => ({ ...subject, coefficient: String(subject.coefficient) })),
      },
    },
  });
  return { year: result.year, sensitivity: result.sensitivity, programs: result.programs };
}

export function isAdmissionPredictionRequest(value: unknown): value is AdmissionPredictionRequest {
  if (typeof value !== 'object' || value === null) return false;
  const request = value as Record<string, unknown>;
  const subjects = request.subjectScores;
  if (typeof subjects !== 'object' || subjects === null) return false;
  const subjectScores = subjects as Record<string, unknown>;
  const subgroupIsValid = request.subgroup === undefined
    || request.subgroup === 'RK'
    || request.subgroup === 'RI'
    || request.subgroup === 'DT'
    || request.subgroup === 'TC';
  const isSubjectList = (items: unknown) => Array.isArray(items) && items.every((item) => {
    if (typeof item !== 'object' || item === null) return false;
    const subject = item as Record<string, unknown>;
    return typeof subject.id === 'string'
      && typeof subject.subject === 'string'
      && typeof subject.score === 'number'
      && Number.isFinite(subject.score)
      && subject.score >= 0
      && subject.score <= 100
      && (subject.coefficient === 1 || subject.coefficient === 1.5);
  });
  return typeof request.professionGroup === 'string'
    && professionGroups.some((group) => group === request.professionGroup)
    && subgroupIsValid
    && (request.examinationLanguage === 'az' || request.examinationLanguage === 'ru')
    && (request.university === undefined || typeof request.university === 'string')
    && (request.profession === undefined || typeof request.profession === 'string')
    && typeof request.graduationExamScore === 'number'
    && Number.isFinite(request.graduationExamScore)
    && request.graduationExamScore >= 0
    && request.graduationExamScore <= admissionRules.graduationMaximum
    && typeof request.admissionExamScore === 'number'
    && Number.isFinite(request.admissionExamScore)
    && request.admissionExamScore >= 0
    && request.admissionExamScore <= admissionRules.admissionMaximum
    && isSubjectList(subjectScores.graduation)
    && isSubjectList(subjectScores.admission);
}
