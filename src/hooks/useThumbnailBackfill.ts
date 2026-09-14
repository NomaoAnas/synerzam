import { useEffect } from 'react';
import { createPdfThumbnail, firstUploadedPdf } from '@/lib/thumbnails';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import type { Course, Exercise } from '@/types';

/** Documents déjà tentés pendant cette session : on ne retente pas en boucle. */
const attempted = new Set<string>();

type Pending = { kind: 'course'; doc: Course; pdf: string } | { kind: 'exercise'; doc: Exercise; pdf: string };

/**
 * Rattrapage des vignettes pour les documents publiés avant leur génération.
 *
 * Tourne dans le tableau de bord de l'auteur : c'est le seul à pouvoir
 * modifier ses documents, et il ne télécharge que ses propres PDF, une seule
 * fois. Les échecs sont silencieux — le document garde sa page composée.
 */
export const useThumbnailBackfill = (courses: Course[], exercises: Exercise[]) => {
  const updateCourse = useCourseStore((state) => state.updateCourse);
  const updateExercise = useExerciseStore((state) => state.updateExercise);

  useEffect(() => {
    const pending: Pending[] = [];
    for (const doc of courses) {
      const pdf = !doc.mainImageUrl && firstUploadedPdf(doc);
      if (pdf && !attempted.has(doc.id)) pending.push({ kind: 'course', doc, pdf });
    }
    for (const doc of exercises) {
      const pdf = !doc.mainImageUrl && firstUploadedPdf(doc);
      if (pdf && !attempted.has(doc.id)) pending.push({ kind: 'exercise', doc, pdf });
    }
    if (pending.length === 0) return;

    let cancelled = false;

    (async () => {
      for (const item of pending) {
        if (cancelled) return;
        attempted.add(item.doc.id);
        try {
          const mainImageUrl = await createPdfThumbnail(item.pdf, item.doc.id);
          if (item.kind === 'course') await updateCourse(item.doc.id, item.doc.teacherId, { mainImageUrl });
          else await updateExercise(item.doc.id, { mainImageUrl });
        } catch (error) {
          console.warn(`Vignette non générée pour « ${item.doc.title} »`, error);
        }
      }
    })();

    // Une mise à jour change la liste et relance l'effet : l'itération en cours
    // s'arrête proprement, la suivante reprend les documents restants.
    return () => {
      cancelled = true;
    };
  }, [courses, exercises, updateCourse, updateExercise]);
};
