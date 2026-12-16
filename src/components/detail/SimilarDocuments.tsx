import { useEffect, useMemo } from 'react';
import { Shelf, ShelfItem } from '@/components/documents/Shelf';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { isExam } from '@/lib/exams';
import type { Course, Exercise } from '@/types';

import { t } from '@/i18n';
interface SimilarDocumentsProps {
  kind: 'course' | 'exercise';
  /** Exercices : des exercices ou des sujets. Cours : des cours ou des ouvrages. */
  variant?: 'exercise' | 'exam' | 'course' | 'book';
  discipline?: string;
  /** Le document affiché, à exclure du rayon. */
  excludeId: string;
  limit?: number;
}

const HEADINGS = {
  course: 'À lire aussi',
  book: 'Autres ouvrages',
  exercise: 'Autres exercices',
  exam: 'Autres sujets',
};

/**
 * Rayon de fin de fiche : même matière d'abord, puis le reste du fonds, pour
 * qu'une lecture en appelle une autre.
 */
export const SimilarDocuments = ({
  kind,
  variant = kind === 'course' ? 'course' : 'exercise',
  discipline,
  excludeId,
  limit = 12,
}: SimilarDocumentsProps) => {
  const { courses, books, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    if (kind === 'course') fetchPublicCourses();
    else fetchPublicExercises();
  }, [kind, fetchPublicCourses, fetchPublicExercises]);

  const items = useMemo(() => {
    const pool: (Course | Exercise)[] =
      kind === 'course'
        ? variant === 'book'
          ? books
          : courses
        : exercises.filter((doc: Exercise) => isExam(doc) === (variant === 'exam'));
    const others = pool.filter((doc) => doc.id !== excludeId && doc.visibility !== 'private');
    const same = others.filter((doc) => doc.discipline === discipline);
    const rest = others.filter((doc) => doc.discipline !== discipline);
    return [...same, ...rest].slice(0, limit);
  }, [kind, variant, courses, books, exercises, excludeId, discipline, limit]);

  if (items.length === 0) return null;

  return (
    <Shelf title={t(HEADINGS[variant])}>
      {items.map((doc) => (
        <ShelfItem key={doc.id}>
          {kind === 'course' ? <CourseCard course={doc as Course} /> : <ExerciseCard exercise={doc as Exercise} />}
        </ShelfItem>
      ))}
    </Shelf>
  );
};
