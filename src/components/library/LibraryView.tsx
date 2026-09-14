import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ContentGrid } from '@/components/cards/ContentGrid';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { FilterSidebar } from '@/components/filters/FilterSidebar';
import { useAuthStore } from '@/store/authStore';
import { applyFilters, SORT_OPTIONS, useContentFilters } from '@/hooks/useContentFilters';
import type { ContentStatsMap } from '@/hooks/useContentStats';
import { getDiscipline } from '@/lib/content';
import { countBookFacets, countExamFacets, countFacets, withDe } from '@/lib/facets';
import type { Course, Exercise } from '@/types';

type LibraryItems = { kind: 'course'; items: Course[] } | { kind: 'exercise'; items: Exercise[] };

type LibraryViewProps = LibraryItems & {
  loading: boolean;
  stats: ContentStatsMap;
  /** « Cours », « Exercices », « Sujets d'examen » */
  title: string;
  description: string;
  publishLabel: string;
  /** Lien du bouton de publication. */
  publishTo?: string;
  /** Section de la liste, pour le fil d'Ariane : « /courses », « /exams »… */
  basePath?: string;
  /** Sujets d'examen : filtres par épreuve et par année. */
  withExamFilters?: boolean;
  /** Ouvrages : filtre par type d'ouvrage. */
  withBookFilters?: boolean;
  emptyLibraryTitle: string;
  emptyLibraryDescription: string;
};

/**
 * Page de catalogue commune aux cours, exercices, sujets et ouvrages : fil
 * d'Ariane, titre qui suit la matière choisie, filtres en colonne sur grand
 * écran (en barre sur mobile), grille dense de vignettes.
 */
export const LibraryView = (props: LibraryViewProps) => {
  const {
    loading,
    stats,
    title,
    description,
    publishLabel,
    publishTo = '/studio?action=publish',
    withExamFilters = false,
    withBookFilters = false,
    emptyLibraryTitle,
    emptyLibraryDescription,
  } = props;
  const { isAuthenticated } = useAuthStore();
  const { filters, setFilter, reset, activeCount } = useContentFilters();

  const all = props.items as (Course | Exercise)[];
  const visible = useMemo(() => applyFilters({ items: all, filters, stats }), [all, filters, stats]);
  const facets = useMemo(() => countFacets(all), [all]);
  const examFacets = useMemo(
    () => (withExamFilters ? countExamFacets(all as Exercise[]) : undefined),
    [all, withExamFilters],
  );
  const bookFacets = useMemo(
    () => (withBookFilters ? countBookFacets(all as Course[]) : undefined),
    [all, withBookFilters],
  );

  const base = props.basePath ?? (props.kind === 'course' ? '/courses' : '/exercises');
  const subject = filters.discipline !== 'all' ? getDiscipline(filters.discipline) : null;
  const heading = subject ? `${title} ${withDe(subject.label)}` : title;
  const isEmptyLibrary = all.length === 0;

  const emptyProps = {
    emptyTitle: isEmptyLibrary ? emptyLibraryTitle : 'Aucun document ne correspond',
    emptyDescription: isEmptyLibrary
      ? emptyLibraryDescription
      : 'Élargissez la recherche ou retirez un filtre pour voir plus de résultats.',
    emptyAction: isEmptyLibrary ? (
      <Button asChild>
        <Link to={publishTo}>{publishLabel}</Link>
      </Button>
    ) : (
      <Button variant="outline" onClick={reset}>
        Effacer les filtres
      </Button>
    ),
  };

  return (
    <div className="page-container py-8 md:py-10">
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          Accueil
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        {subject ? (
          <>
            <Link to={base} className="transition-colors hover:text-foreground">
              {title}
            </Link>
            <span className="mx-2" aria-hidden>
              /
            </span>
            <span className="text-foreground">{subject.label}</span>
          </>
        ) : (
          <span className="text-foreground">{title}</span>
        )}
      </nav>

      <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1>{heading}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden lg:block">
            <Select value={filters.sort} onValueChange={(value) => setFilter('sort', value)}>
              <SelectTrigger className="h-9 w-[190px]" aria-label="Trier les documents">
                <SelectValue placeholder="Trier" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map(({ value, label }) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {isAuthenticated && (
            <Button asChild size="sm" className="h-9">
              <Link to={publishTo}>
                <Plus className="h-4 w-4" aria-hidden />
                {publishLabel}
              </Link>
            </Button>
          )}
        </div>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <FilterSidebar
          className="hidden lg:sticky lg:top-20 lg:block lg:self-start"
          filters={filters}
          onChange={setFilter}
          onReset={reset}
          activeCount={activeCount}
          facets={facets}
          examFacets={examFacets}
          bookFacets={bookFacets}
        />

        <div className="min-w-0">
          <div className="mb-6 lg:hidden">
            <ContentFilters
              filters={filters}
              onChange={setFilter}
              onReset={reset}
              activeCount={activeCount}
              resultCount={visible.length}
              showExamType={withExamFilters}
              showBookType={withBookFilters}
            />
          </div>

          <p className="mb-5 hidden text-sm text-muted-foreground lg:block" aria-live="polite">
            <span className="font-numeric font-semibold text-foreground">{visible.length}</span>{' '}
            {visible.length > 1 ? 'documents' : 'document'}
          </p>

          {props.kind === 'course' ? (
            <ContentGrid
              kind="course"
              items={visible as Course[]}
              stats={stats}
              density="sidebar"
              loading={loading && isEmptyLibrary}
              {...emptyProps}
            />
          ) : (
            <ContentGrid
              kind="exercise"
              items={visible as Exercise[]}
              stats={stats}
              density="sidebar"
              loading={loading && isEmptyLibrary}
              {...emptyProps}
            />
          )}
        </div>
      </div>
    </div>
  );
};
