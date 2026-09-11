import { useEffect, useMemo } from 'react';
import { DocumentThumb } from '@/components/documents/DocumentThumb';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { DISCIPLINES } from '@/lib/content';
import { examLabel, isExam } from '@/lib/exams';
import { resolveThumbnail, type Thumbnail } from '@/lib/thumbnails';
import type { Course, Exercise } from '@/types';

interface WallPage {
  key: string;
  title: string;
  discipline: string;
  fileType?: string;
  thumbnail: Thumbnail | null;
  examLabel?: string;
}

/** Trois colonnes, trois vitesses : le mur ne se lit jamais comme une grille figée. */
const COLUMNS = [
  { duration: 48, delay: 0 },
  { duration: 62, delay: -20 },
  { duration: 54, delay: -9 },
];

const MIN_PAGES = 12;
const MAX_PAGES = 18;
const FADE = 'linear-gradient(to bottom, transparent, black 12%, black 72%, transparent)';

/**
 * Mur de documents des pages de connexion et d'inscription.
 *
 * On montre ce que le compte ouvre : les vraies pages du fonds, qui défilent
 * lentement. Tant que le fonds est maigre, des pages composées par matière
 * complètent le mur — purement décoratives, masquées aux lecteurs d'écran.
 */
export const DocumentWall = () => {
  const { courses, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  const columns = useMemo(() => {
    const toPage = (doc: Course | Exercise, exam?: string): WallPage => ({
      key: doc.id,
      title: doc.title,
      discipline: doc.discipline,
      fileType: doc.typeFile,
      thumbnail: resolveThumbnail(doc),
      examLabel: exam,
    });

    const pages: WallPage[] = [
      ...courses.filter((doc) => doc.visibility !== 'private').map((doc) => toPage(doc)),
      ...exercises
        .filter((doc) => doc.visibility !== 'private')
        .map((doc) => toPage(doc, isExam(doc) ? examLabel(doc.exam) : undefined)),
    ]
      // Les vraies vignettes d'abord : ce sont elles qui font le mur
      .sort((a, b) => Number(Boolean(b.thumbnail)) - Number(Boolean(a.thumbnail)));

    for (const { value, label } of DISCIPLINES) {
      if (pages.length >= MIN_PAGES) break;
      pages.push({ key: `matiere-${value}`, title: label, discipline: value, fileType: 'pdf', thumbnail: null });
    }

    const selection = pages.slice(0, MAX_PAGES);
    return COLUMNS.map((_, column) => selection.filter((_, index) => index % COLUMNS.length === column));
  }, [courses, exercises]);

  return (
    <div
      aria-hidden
      className="absolute inset-0 grid grid-cols-3 gap-5 px-8"
      style={{ maskImage: FADE, WebkitMaskImage: FADE }}
    >
      {columns.map((column, index) => (
        <div key={index} className="overflow-hidden">
          {/* Colonne dupliquée : l'animation remonte de moitié et boucle sans à-coup */}
          <div
            className="flex animate-marquee-up flex-col gap-5 pb-5"
            style={{ animationDuration: `${COLUMNS[index].duration}s`, animationDelay: `${COLUMNS[index].delay}s` }}
          >
            {[...column, ...column].map((page, position) => (
              <DocumentThumb
                key={`${page.key}-${position}`}
                title={page.title}
                discipline={page.discipline}
                fileType={page.fileType}
                thumbnail={page.thumbnail}
                examLabel={page.examLabel}
                className="rounded-[4px] border border-border shadow-warm-md"
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};
