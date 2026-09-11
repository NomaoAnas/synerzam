import type { ExamInfo, ExamType } from '@/types';

/**
 * Sujets : bac, brevet, concours, examens, devoirs, interrogations.
 *
 * Un sujet est rangé avec les exercices (un énoncé, un corrigé facultatif),
 * distingué par `docType: 'exam'` et complété par les informations de
 * l'épreuve. Les règles Firestore des exercices s'appliquent telles quelles.
 */

export interface ExamTypeMeta {
  value: ExamType;
  label: string;
  /** Forme courte, pour les badges : « Bac 2024 ». */
  short: string;
}

export const EXAM_TYPES: ExamTypeMeta[] = [
  { value: 'bac', label: 'Baccalauréat', short: 'Bac' },
  { value: 'brevet', label: 'Brevet · Concours de 9e', short: 'Brevet' },
  { value: 'concours', label: 'Concours', short: 'Concours' },
  { value: 'examen', label: 'Examen', short: 'Examen' },
  { value: 'devoir', label: 'Devoir', short: 'Devoir' },
  { value: 'interrogation', label: 'Interrogation', short: 'Interro' },
];

export const EXAM_SESSIONS = ['Session principale', 'Session de contrôle', 'Rattrapage'] as const;

export const getExamType = (value?: string | null): ExamTypeMeta =>
  EXAM_TYPES.find((type) => type.value === value) ?? EXAM_TYPES[3];

export const isExam = (doc?: { docType?: string } | null): boolean => doc?.docType === 'exam';

/** « Bac 2024 », ou « Bac 2024 · Session de contrôle » avec la session. */
export const examLabel = (exam?: ExamInfo | null, withSession = false): string => {
  if (!exam) return '';
  const base = [getExamType(exam.type).short, exam.year].filter(Boolean).join(' ');
  return withSession && exam.session ? `${base} · ${exam.session}` : base;
};

/** Années proposées au dépôt : de l'année en cours à vingt-cinq ans en arrière. */
export const examYears = (): number[] => {
  const now = new Date().getFullYear();
  return Array.from({ length: 26 }, (_, index) => now - index);
};

/** Chemin de la fiche d'un exercice ou d'un sujet. */
export const exercisePath = (doc: { id: string; docType?: string }): string =>
  `${isExam(doc) ? '/exams' : '/exercises'}/${doc.id}`;
