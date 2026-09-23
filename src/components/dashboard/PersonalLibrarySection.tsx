import { ReactNode, useMemo, useState } from 'react';
import { BookLock, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/common/EmptyState';
import { CoursesSection } from '@/components/dashboard/CoursesSection';
import { ExercisesSection } from '@/components/dashboard/ExercisesSection';
import { QuotaBar } from '@/components/membership/QuotaBar';
import { usePersonalQuota } from '@/hooks/useMembership';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import { isBook } from '@/lib/books';
import { isExam } from '@/lib/exams';
import type { Course, Exercise } from '@/types';
import { cn } from '@/lib/utils';

type Family = 'courses' | 'exercises' | 'exams' | 'books';
type Filter = 'all' | Family;

const FAMILIES: { id: Family; label: string }[] = [
  { id: 'courses', label: 'Cours' },
  { id: 'exercises', label: 'Exercices' },
  { id: 'exams', label: 'Sujets' },
  { id: 'books', label: 'Ouvrages' },
];

interface PersonalLibrarySectionProps {
  /** Cours et ouvrages de l'auteur, toutes diffusions confondues. */
  courses: Course[];
  /** Exercices et sujets de l'auteur, toutes diffusions confondues. */
  exercises: Exercise[];
  courseStats: ContentStatsMap;
  exerciseStats: ContentStatsMap;
  loading: boolean;
  onAdd: () => void;
  onChanged: () => void;
}

/**
 * Studio — Ma bibliothèque personnelle : les documents que l'auteur garde
 * pour lui, rangés par famille. Il peut les lire, les modifier, les supprimer,
 * et les publier le jour venu depuis « Modifier ».
 */
export function PersonalLibrarySection({
  courses,
  exercises,
  courseStats,
  exerciseStats,
  loading,
  onAdd,
  onChanged,
}: PersonalLibrarySectionProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const quota = usePersonalQuota();

  const personal = useMemo(() => {
    const ownCourses = courses.filter((doc) => doc.visibility === 'personal');
    const ownExercises = exercises.filter((doc) => doc.visibility === 'personal');
    return {
      courses: ownCourses.filter((doc) => !isBook(doc)),
      books: ownCourses.filter(isBook),
      exercises: ownExercises.filter((doc) => !isExam(doc)),
      exams: ownExercises.filter(isExam),
    };
  }, [courses, exercises]);

  const counts: Record<Family, number> = {
    courses: personal.courses.length,
    exercises: personal.exercises.length,
    exams: personal.exams.length,
    books: personal.books.length,
  };
  const total = counts.courses + counts.exercises + counts.exams + counts.books;
  // Une famille vidée (document publié ou supprimé) ramène sur « Tout ».
  const active: Filter = filter !== 'all' && counts[filter] === 0 ? 'all' : filter;
  const shows = (family: Family) => (active === 'all' || active === family) && counts[family] > 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-xl border border-primary/20 bg-accent p-5 sm:flex-row sm:items-center">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-card text-accent-foreground">
          <BookLock className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-accent-foreground">Visible par vous seul</p>
          <p className="mt-0.5 text-sm text-foreground/80">
            Ni publics, ni accessibles avec un code : vos documents ne se perdent plus. Pour en publier un, ouvrez
            son menu et choisissez « Modifier ».
          </p>
        </div>
        <Button onClick={onAdd} className="rounded-full sm:shrink-0">
          <Plus className="h-4 w-4" aria-hidden />
          Ajouter à ma bibliothèque
        </Button>
      </div>

      <QuotaBar quota={quota} />

      {total === 0 ? (
        loading ? (
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4" aria-hidden>
            {Array.from({ length: 3 }, (_, index) => (
              <li key={index} className="aspect-[4/5] animate-pulse rounded-xl bg-muted" />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={BookLock}
            title="Votre bibliothèque personnelle est vide"
            description="Rangez-y vos cours, sujets, livres ou modèles de lettres : vous seul pouvez les voir, et vous pourrez les publier quand vous voudrez."
            action={
              <Button onClick={onAdd} className="rounded-full">
                Ajouter un document
              </Button>
            }
            className="bg-card"
          />
        )
      ) : (
        <>
          <div role="tablist" aria-label="Famille de documents" className="flex flex-wrap gap-2">
            {[{ id: 'all' as const, label: 'Tout', count: total }, ...FAMILIES.map((family) => ({ ...family, count: counts[family.id] }))]
              .filter(({ count }) => count > 0)
              .map(({ id, label, count }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active === id}
                  onClick={() => setFilter(id)}
                  className={cn(
                    'h-9 rounded-full border px-4 text-sm font-medium transition-colors',
                    active === id
                      ? 'border-transparent bg-foreground text-background'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground',
                  )}
                >
                  {label}
                  <span className="ml-1.5 font-numeric text-xs opacity-70">{count}</span>
                </button>
              ))}
          </div>

          {shows('courses') && (
            <Family title="Cours">
              <CoursesSection
                courses={personal.courses}
                loading={false}
                stats={courseStats}
                onPublishCourse={onAdd}
                onChanged={onChanged}
                hideVisibilityFilter
              />
            </Family>
          )}
          {shows('exercises') && (
            <Family title="Exercices">
              <ExercisesSection
                exercises={personal.exercises}
                loading={false}
                stats={exerciseStats}
                onPublishExercise={onAdd}
                onChanged={onChanged}
                hideVisibilityFilter
              />
            </Family>
          )}
          {shows('exams') && (
            <Family title="Sujets">
              <ExercisesSection
                variant="exam"
                exercises={personal.exams}
                loading={false}
                stats={exerciseStats}
                onPublishExercise={onAdd}
                onChanged={onChanged}
                hideVisibilityFilter
              />
            </Family>
          )}
          {shows('books') && (
            <Family title="Ouvrages">
              <CoursesSection
                variant="book"
                courses={personal.books}
                loading={false}
                stats={courseStats}
                onPublishCourse={onAdd}
                onChanged={onChanged}
                hideVisibilityFilter
              />
            </Family>
          )}
        </>
      )}
    </div>
  );
}

const Family = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h3 className="mb-4 text-base font-semibold">{title}</h3>
    {children}
  </section>
);
