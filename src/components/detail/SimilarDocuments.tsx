import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { DocumentThumb } from '@/components/documents/DocumentThumb';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { getDiscipline } from '@/lib/content';
import { resolveThumbnail } from '@/lib/thumbnails';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

interface SimilarDocumentsProps {
  kind: 'course' | 'exercise';
  discipline?: string;
  /** Le document affiché, à exclure de la liste. */
  excludeId: string;
  limit?: number;
}

/**
 * « Documents similaires » : même matière d'abord, puis le reste du fonds,
 * pour qu'une lecture en appelle une autre.
 */
export const SimilarDocuments = ({ kind, discipline, excludeId, limit = 6 }: SimilarDocumentsProps) => {
  const { courses, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    if (kind === 'course') fetchPublicCourses();
    else fetchPublicExercises();
  }, [kind, fetchPublicCourses, fetchPublicExercises]);

  const items = useMemo(() => {
    const pool = (kind === 'course' ? courses : exercises) as (Course | Exercise)[];
    const others = pool.filter((doc) => doc.id !== excludeId && doc.visibility !== 'private');
    const same = others.filter((doc) => doc.discipline === discipline);
    const rest = others.filter((doc) => doc.discipline !== discipline);
    return [...same, ...rest].slice(0, limit);
  }, [kind, courses, exercises, excludeId, discipline, limit]);

  if (items.length === 0) return null;

  const base = kind === 'course' ? '/courses' : '/exercises';

  return (
    <section aria-labelledby="documents-similaires">
      <h2 id="documents-similaires" className="font-sans text-sm font-semibold">
        Documents similaires
      </h2>
      <ul className="mt-4 space-y-4">
        {items.map((doc) => {
          const subject = getDiscipline(doc.discipline);
          return (
            <li key={doc.id}>
              <Link to={`${base}/${doc.id}`} className="group flex gap-3 rounded-sm">
                <DocumentThumb
                  title={doc.title}
                  discipline={doc.discipline}
                  fileType={doc.typeFile}
                  thumbnail={resolveThumbnail(doc)}
                  className="w-16 shrink-0 rounded-[3px] border border-border shadow-warm transition-shadow group-hover:shadow-warm-md"
                />
                <span className="min-w-0 pt-0.5">
                  <span className="line-clamp-2 text-sm font-semibold leading-snug transition-colors group-hover:text-primary">
                    {doc.title}
                  </span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">{doc.teacherName}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span className={cn('h-2 w-2 shrink-0 rounded-full', subject.solid)} aria-hidden />
                    {subject.label}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
