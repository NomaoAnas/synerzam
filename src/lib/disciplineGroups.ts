import { DISCIPLINES } from '@/lib/content';
import { examLabel, isExam } from '@/lib/exams';
import { resolveThumbnail, type Thumbnail } from '@/lib/thumbnails';
import type { Course, Exercise } from '@/types';

export interface DisciplineGroup {
  value: string;
  counts: { courses: number; exercises: number; exams: number };
  /** Quelques documents de la matière, pour composer l'aperçu de la tuile. */
  samples: { id: string; title: string; typeFile?: string; thumbnail: Thumbnail | null; examLabel?: string }[];
}

export const groupTotal = (group: DisciplineGroup): number =>
  group.counts.courses + group.counts.exercises + group.counts.exams;

/**
 * Contenu de chaque matière : décompte par type de document et quelques pages
 * pour l'aperçu, les vraies vignettes d'abord. Les matières sont triées de la
 * mieux fournie à la moins fournie ; « Autre » n'apparaît que si elle contient
 * quelque chose.
 *
 * On attend ici des documents publics : c'est au composant appelant de
 * retirer ce qui est privé.
 */
export const buildDisciplineGroups = (courses: Course[], exercises: Exercise[]): DisciplineGroup[] => {
  const byDiscipline = new Map<string, DisciplineGroup>();
  for (const { value } of DISCIPLINES) {
    byDiscipline.set(value, { value, counts: { courses: 0, exercises: 0, exams: 0 }, samples: [] });
  }

  const add = (group: DisciplineGroup | undefined, doc: Course | Exercise, exam?: string) => {
    group?.samples.push({
      id: doc.id,
      title: doc.title,
      typeFile: doc.typeFile,
      thumbnail: resolveThumbnail(doc),
      examLabel: exam,
    });
  };

  for (const course of courses) {
    const group = byDiscipline.get(course.discipline);
    if (group) group.counts.courses += 1;
    add(group, course);
  }

  for (const exercise of exercises) {
    const group = byDiscipline.get(exercise.discipline);
    const exam = isExam(exercise);
    if (group) {
      if (exam) group.counts.exams += 1;
      else group.counts.exercises += 1;
    }
    add(group, exercise, exam ? examLabel(exercise.exam) : undefined);
  }

  return [...byDiscipline.values()]
    .map((group) => ({
      ...group,
      samples: [...group.samples].sort((a, b) => Number(Boolean(b.thumbnail)) - Number(Boolean(a.thumbnail))),
    }))
    .filter((group) => group.value !== 'autre' || groupTotal(group) > 0)
    .sort((a, b) => groupTotal(b) - groupTotal(a));
};
