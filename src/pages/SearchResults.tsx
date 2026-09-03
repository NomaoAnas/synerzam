import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentFilters, applyFilters } from '@/hooks/useContentFilters';
import { useContentStats } from '@/hooks/useContentStats';
import { PageHeader } from '@/components/common/PageHeader';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { ContentGrid } from '@/components/cards/ContentGrid';
import { EmptyState } from '@/components/common/EmptyState';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Tab = 'all' | 'courses' | 'exercises';

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'courses', label: 'Cours' },
  { value: 'exercises', label: 'Exercices' },
];

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>('all');

  const { courses, loading: coursesLoading, fetchPublicCourses } = useCourseStore();
  const { exercises, loading: exercisesLoading, fetchPublicExercises } = useExerciseStore();
  const { filters, setFilter, reset, activeCount } = useContentFilters();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => courses.map((course) => course.id), [courses]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => exercises.map((exercise) => exercise.id), [exercises]),
  );

  const matchedCourses = useMemo(
    () => applyFilters({ items: courses, filters, stats: courseStats }),
    [courses, filters, courseStats],
  );
  const matchedExercises = useMemo(
    () => applyFilters({ items: exercises, filters, stats: exerciseStats }),
    [exercises, filters, exerciseStats],
  );

  const loading = (coursesLoading || exercisesLoading) && courses.length === 0 && exercises.length === 0;
  const total = matchedCourses.length + matchedExercises.length;
  const query = searchParams.get('q')?.trim();

  const counts: Record<Tab, number> = {
    all: total,
    courses: matchedCourses.length,
    exercises: matchedExercises.length,
  };

  const showCourses = tab === 'all' || tab === 'courses';
  const showExercises = tab === 'all' || tab === 'exercises';

  return (
    <div className="page-container py-10 md:py-14">
      <PageHeader
        eyebrow="Recherche"
        title={query ? `« ${query} »` : 'Rechercher un document'}
        description={
          query
            ? `${total} ${total > 1 ? 'documents correspondent' : 'document correspond'} à cette recherche.`
            : 'Tapez un mot-clé, un titre ou le nom d’un auteur pour trouver un document.'
        }
      />

      <div className="mt-8">
        <ContentFilters
          filters={filters}
          onChange={setFilter}
          onReset={reset}
          activeCount={activeCount}
          resultCount={total}
        />
      </div>

      {/* Onglets : filets soulignés, dans l'esprit du reste du site */}
      <div className="mt-6 flex gap-1 border-b border-border" role="tablist" aria-label="Type de document">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              'relative -mb-px px-4 py-2.5 text-sm font-medium transition-colors',
              tab === value
                ? 'border-b-2 border-primary text-foreground'
                : 'border-b-2 border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
            <span className="ml-2 font-numeric text-xs text-muted-foreground">{counts[value]}</span>
          </button>
        ))}
      </div>

      <div className="mt-10 space-y-16">
        {total === 0 && !loading ? (
          <EmptyState
            icon={Search}
            title="Aucun résultat"
            description={
              query
                ? `Rien ne correspond à « ${query} ». Essayez un terme plus court, ou parcourez les disciplines.`
                : 'Lancez une recherche pour voir des résultats.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="outline">
                  <Link to="/courses">Parcourir les cours</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/exercises">Parcourir les exercices</Link>
                </Button>
              </div>
            }
          />
        ) : (
          <>
            {showCourses && (matchedCourses.length > 0 || loading) && (
              <section>
                <SectionHeading
                  title="Cours"
                  linkTo={tab === 'all' && matchedCourses.length > 6 ? '/courses' : undefined}
                  linkLabel="Tous les cours"
                />
                <ContentGrid
                  kind="course"
                  items={tab === 'all' ? matchedCourses.slice(0, 6) : matchedCourses}
                  stats={courseStats}
                  loading={loading}
                  skeletonCount={3}
                />
              </section>
            )}

            {showExercises && (matchedExercises.length > 0 || loading) && (
              <section>
                <SectionHeading
                  title="Exercices"
                  linkTo={tab === 'all' && matchedExercises.length > 6 ? '/exercises' : undefined}
                  linkLabel="Tous les exercices"
                />
                <ContentGrid
                  kind="exercise"
                  items={tab === 'all' ? matchedExercises.slice(0, 6) : matchedExercises}
                  stats={exerciseStats}
                  loading={loading}
                  skeletonCount={3}
                />
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default SearchResults;
