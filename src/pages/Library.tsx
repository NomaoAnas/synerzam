import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { LibraryFilters } from '@/components/library/LibraryFilters';
import { LibraryGrid } from '@/components/library/LibraryGrid';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { useLibraryFilters } from '@/hooks/useLibraryFilters';
import { getDiscipline } from '@/lib/content';
import { withDe } from '@/lib/facets';
import {
  courseEntry,
  exerciseEntry,
  filterLabel,
  FILTER_KEYS,
  getKind,
  matches,
  sortEntries,
  SORT_OPTIONS,
  type FilterKey,
} from '@/lib/library';

import { getLang, plural, t } from '@/i18n';
/**
 * Bibliothèque : le fonds entier sur une seule page.
 *
 * Plus de liste par famille de documents — cours, exercices, sujets et
 * ouvrages sont mêlés, et les filtres à cocher taillent la liste : trois
 * matières, deux formats, une épreuve, tout à la fois si besoin.
 */
const Library = () => {
  const { isAuthenticated } = useAuthStore();
  const { courses, books, loading: coursesLoading, fetchPublicCourses } = useCourseStore();
  const { exercises, loading: exercisesLoading, fetchPublicExercises } = useExerciseStore();
  const { filters, toggle, setSearch, setSort, clear, reset, activeCount } = useLibraryFilters();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  const entries = useMemo(
    () => [...courses.map(courseEntry), ...books.map(courseEntry), ...exercises.map(exerciseEntry)],
    [courses, books, exercises],
  );

  // Les compteurs des deux collections, lus en quelques requêtes puis réunis.
  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => [...courses, ...books].map((doc) => doc.id), [courses, books]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => exercises.map((doc) => doc.id), [exercises]),
  );
  const stats = useMemo(() => ({ ...courseStats, ...exerciseStats }), [courseStats, exerciseStats]);

  const visible = useMemo(
    () => sortEntries(entries.filter((entry) => matches(entry, filters)), filters.sort, stats),
    [entries, filters, stats],
  );

  // Le titre suit les filtres quand ils désignent une seule chose.
  const kind = filters.kinds.length === 1 ? getKind(filters.kinds[0]) : null;
  const subject = filters.disciplines.length === 1 ? getDiscipline(filters.disciplines[0]) : null;
  // En anglais, pas d'élision à faire : « Courses · Mathematics ».
  const heading =
    getLang() === 'en'
      ? [kind ? kind.plural : t('Bibliothèque'), subject?.label].filter(Boolean).join(' · ')
      : [kind ? kind.plural : 'Bibliothèque', subject ? withDe(subject.label) : null].filter(Boolean).join(' ');

  const isEmptyLibrary = entries.length === 0;
  const loading = (coursesLoading || exercisesLoading) && isEmptyLibrary;

  const panel = (
    <LibraryFilters entries={entries} filters={filters} onToggle={toggle} onSearch={setSearch} onClear={clear} />
  );

  return (
    <div className="page-container py-8 md:py-10">
      <nav aria-label={t('Fil d\'Ariane')} className="text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          {t('Accueil')}
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        <span className="text-foreground">{t('Bibliothèque')}</span>
      </nav>

      <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1>{heading}</h1>
          <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
            {t('Cours, exercices, sujets d\'examen et ouvrages partagés par la communauté. Cochez les matières et les formats qui vous intéressent.')}
          </p>
        </div>

        {isAuthenticated && (
          <Button asChild size="sm" className="h-9">
            <Link to="/studio?action=publish">
              <Plus className="h-4 w-4" aria-hidden />
              {t('Publier un document')}
            </Link>
          </Button>
        )}
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <div className="hidden lg:sticky lg:top-20 lg:block lg:self-start">{panel}</div>

        <div className="min-w-0">
          <div className="flex items-center gap-3 border-b border-border pb-4">
            {/* Sur petit écran, les filtres s'ouvrent en panneau latéral */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="h-9 lg:hidden">
                  <SlidersHorizontal className="h-4 w-4" aria-hidden />
                  {t('Filtres')}
                  {activeCount > 0 && (
                    <span className="ml-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 font-numeric text-[0.7rem] font-semibold text-primary-foreground">
                      {activeCount}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[19rem] overflow-y-auto sm:w-[21rem]">
                <SheetHeader className="text-left">
                  <SheetTitle>{t('Filtres')}</SheetTitle>
                </SheetHeader>
                <div className="mt-6 pb-10">{panel}</div>
              </SheetContent>
            </Sheet>

            <p className="text-sm text-muted-foreground" aria-live="polite">
              {plural(visible.length, '{{count}} document', '{{count}} documents')}
            </p>

            <Select value={filters.sort} onValueChange={setSort}>
              <SelectTrigger className="ml-auto h-9 w-[150px] bg-surface sm:w-[190px]" aria-label={t('Trier les documents')}>
                <SelectValue placeholder={t('Trier')} />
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

          {activeCount > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {filters.search && (
                <Chip label={`« ${filters.search} »`} onRemove={() => setSearch('')} />
              )}
              {FILTER_KEYS.flatMap((key: FilterKey) =>
                filters[key].map((value) => (
                  <Chip
                    key={`${key}-${value}`}
                    label={filterLabel(key, value)}
                    onRemove={() => toggle(key, value)}
                  />
                )),
              )}
              <Button variant="ghost" size="sm" onClick={reset} className="h-7 px-2 text-xs text-muted-foreground">
                {t('Tout effacer')}
              </Button>
            </div>
          )}

          <div className="mt-6">
            <LibraryGrid
              entries={visible}
              stats={stats}
              loading={loading}
              emptyTitle={isEmptyLibrary ? t('La bibliothèque est encore vide') : t('Aucun document ne correspond')}
              emptyDescription={
                isEmptyLibrary
                  ? t('Soyez la première personne à déposer un document : il apparaîtra ici pour tout le monde.')
                  : t('Retirez un filtre ou élargissez la recherche pour voir plus de résultats.')
              }
              emptyAction={
                isEmptyLibrary ? (
                  <Button asChild>
                    <Link to="/studio?action=publish">{t('Publier un document')}</Link>
                  </Button>
                ) : (
                  <Button variant="outline" onClick={reset}>
                    {t('Effacer les filtres')}
                  </Button>
                )
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/** Rappel d'un filtre actif, retirable d'un clic. */
const Chip = ({ label, onRemove }: { label: string; onRemove: () => void }) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface py-1 pl-3 pr-1.5 text-xs font-medium">
    {label}
    <button
      type="button"
      onClick={onRemove}
      aria-label={t('Retirer le filtre {{label}}', { label })}
      className="grid h-4 w-4 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
    >
      <X className="h-3 w-3" aria-hidden />
    </button>
  </span>
);

export default Library;
