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
import { isExam } from '@/lib/exams';
import { cn } from '@/lib/utils';

type Tab = 'all' | 'courses' | 'exercises' | 'exams' | 'books';

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: 'Tout' },
  { value: 'courses', label: 'Cours' },
  { value: 'exercises', label: 'Exercices' },
  { value: 'exams', label: 'Sujets' },
  { value: 'books', label: 'Ouvrages' },
];

/** En vue « Tout », chaque famille montre ses premiers résultats. */
const PREVIEW = 6;

const SearchResults = () => {
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>('all');

  const { courses, books, loading: coursesLoading, fetchPublicCourses } = useCourseStore();
  const { exercises: allExercises, loading: exercisesLoading, fetchPublicExercises } = useExerciseStore();
  const { filters, setFilter, reset, activeCount } = useContentFilters();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  // Cours et ouvrages comptent ensemble, dans `courseStatistics`.
  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => [...courses, ...books].map((course) => course.id), [courses, books]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => allExercises.map((exercise) => exercise.id), [allExercises]),
  );

  const matchedCourses = useMemo(
    () => applyFilters({ items: courses, filters, stats: courseStats }),
    [courses, filters, courseStats],
  );
  const matchedBooks = useMemo(
    () => applyFilters({ items: books, filters, stats: courseStats }),
    [books, filters, courseStats],
  );
  const matchedAll = useMemo(
    () => applyFilters({ items: allExercises, filters, stats: exerciseStats }),
    [allExercises, filters, exerciseStats],
  );
  const matchedExercises = useMemo(() => matchedAll.filter((e) => !isExam(e)), [matchedAll]);
  const matchedExams = useMemo(() => matchedAll.filter(isExam), [matchedAll]);

  const loading =
    (coursesLoading || exercisesLoading) && courses.length === 0 && books.length === 0 && allExercises.length === 0;
  const total = matchedCourses.length + matchedBooks.length + matchedAll.length;
  const query = searchParams.get('q')?.trim();

  const counts: Record<Tab, number> = {
    all: total,
    courses: matchedCourses.length,
    exercises: matchedExercises.length,
    exams: matchedExams.length,
    books: matchedBooks.length,
  };

  const sections = [
    { tab: 'courses' as const, title: 'Cours', link: '/courses', kind: 'course' as const, items: matchedCourses, stats: courseStats },
    { tab: 'exams' as const, title: 'Sujets', link: '/exams', kind: 'exercise' as const, items: matchedExams, stats: exerciseStats },
    { tab: 'exercises' as const, title: 'Exercices', link: '/exercises', kind: 'exercise' as const, items: matchedExercises, stats: exerciseStats },
    { tab: 'books' as const, title: 'Ouvrages', link: '/ouvrages', kind: 'course' as const, items: matchedBooks, stats: courseStats },
  ];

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
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border scrollbar-none" role="tablist" aria-label="Type de document">
        {TABS.map(({ value, label }) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              'relative -mb-px whitespace-nowrap px-4 py-2.5 text-sm font-medium transition-colors',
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
                ? `Rien ne correspond à « ${query} ». Essayez un terme plus court, ou parcourez les rayons.`
                : 'Lancez une recherche pour voir des résultats.'
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button asChild variant="outline">
                  <Link to="/courses">Cours</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/exercises">Exercices</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/exams">Sujets</Link>
                </Button>
                <Button asChild variant="outline">
                  <Link to="/ouvrages">Ouvrages</Link>
                </Button>
              </div>
            }
          />
        ) : (
          sections
            .filter((section) => (tab === 'all' || tab === section.tab) && (section.items.length > 0 || loading))
            .map((section) => (
              <section key={section.tab}>
                <SectionHeading
                  title={section.title}
                  linkTo={tab === 'all' && section.items.length > PREVIEW ? section.link : undefined}
                  linkLabel="Tout voir"
                />
                {section.kind === 'course' ? (
                  <ContentGrid
                    kind="course"
                    items={tab === 'all' ? section.items.slice(0, PREVIEW) : section.items}
                    stats={section.stats}
                    loading={loading}
                    skeletonCount={6}
                  />
                ) : (
                  <ContentGrid
                    kind="exercise"
                    items={tab === 'all' ? section.items.slice(0, PREVIEW) : section.items}
                    stats={section.stats}
                    loading={loading}
                    skeletonCount={6}
                  />
                )}
              </section>
            ))
        )}
      </div>
    </div>
  );
};

export default SearchResults;
