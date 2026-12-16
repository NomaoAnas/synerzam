import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, Smartphone, Upload } from 'lucide-react';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { HeroSection } from '@/components/home/HeroSection';
import { DisciplineShelf } from '@/components/home/DisciplineShelf';
import { Shelf, ShelfItem } from '@/components/documents/Shelf';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { ContentCardSkeleton } from '@/components/common/ContentCardSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/common/BrandMark';
import { DISCIPLINES } from '@/lib/content';
import { buildDisciplineGroups, groupTotal } from '@/lib/disciplineGroups';
import { libraryPath } from '@/lib/library';
import { isExam } from '@/lib/exams';
import type { Course, Exercise } from '@/types';

import { t } from '@/i18n';
type Entry = { kind: 'course'; doc: Course } | { kind: 'exercise'; doc: Exercise };

const SHELF_SIZE = 12;

/** L'accueil montre les neuf matières les mieux fournies ; Explorer, toutes. */
const HOME_DISCIPLINES = 9;

const Index = () => {
  const { courses, books, fetchPublicCourses, loading: coursesLoading } = useCourseStore();
  const { exercises, fetchPublicExercises, loading: exercisesLoading } = useExerciseStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  // La vitrine ne montre que ce que tout le monde peut ouvrir.
  const publicCourses = useMemo(() => courses.filter((c) => c.visibility !== 'private'), [courses]);
  const publicAll = useMemo(() => exercises.filter((e) => e.visibility !== 'private'), [exercises]);
  const publicExercises = useMemo(() => publicAll.filter((e) => !isExam(e)), [publicAll]);
  const publicExams = useMemo(() => publicAll.filter(isExam), [publicAll]);
  const publicBooks = useMemo(() => books.filter((b) => b.visibility !== 'private'), [books]);

  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => [...publicCourses, ...publicBooks].map((c) => c.id), [publicCourses, publicBooks]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => publicAll.map((e) => e.id), [publicAll]),
  );

  const all: Entry[] = useMemo(
    () => [
      ...publicCourses.map((doc) => ({ kind: 'course' as const, doc })),
      ...publicAll.map((doc) => ({ kind: 'exercise' as const, doc })),
      ...publicBooks.map((doc) => ({ kind: 'course' as const, doc })),
    ],
    [publicCourses, publicAll, publicBooks],
  );

  const viewsOf = (entry: Entry) =>
    (entry.kind === 'course' ? courseStats[entry.doc.id] : exerciseStats[entry.doc.id])?.viewsCount ?? 0;

  // « Les plus consultés » n'apparaît que si des consultations existent :
  // un classement de documents tous à zéro ne dirait rien.
  const popular = useMemo(
    () => [...all].filter((entry) => viewsOf(entry) > 0).sort((a, b) => viewsOf(b) - viewsOf(a)).slice(0, SHELF_SIZE),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [all, courseStats, exerciseStats],
  );

  // Sujets : les sessions les plus récentes d'abord
  const recentExams = useMemo(
    () => [...publicExams].sort((a, b) => (b.exam?.year ?? 0) - (a.exam?.year ?? 0)).slice(0, SHELF_SIZE),
    [publicExams],
  );

  // Exercices : ceux qui ont une correction passent devant.
  const correctedFirst = useMemo(
    () => [...publicExercises].sort((a, b) => Number(b.hasCorrection) - Number(a.hasCorrection)).slice(0, SHELF_SIZE),
    [publicExercises],
  );

  const groups = useMemo(() => buildDisciplineGroups(publicCourses, publicAll), [publicCourses, publicAll]);

  // Un rayon pour chacune des deux matières les mieux fournies
  const featured = useMemo(
    () =>
      groups
        .filter((group) => group.value !== 'autre' && groupTotal(group) >= 3)
        .slice(0, 2)
        .map((group) => ({
          value: group.value,
          label: DISCIPLINES.find((d) => d.value === group.value)?.label ?? group.value,
          entries: all.filter(({ doc }) => doc.discipline === group.value).slice(0, SHELF_SIZE),
        })),
    [groups, all],
  );

  const renderEntry = (entry: Entry) => (
    <ShelfItem key={`${entry.kind}-${entry.doc.id}`}>
      {entry.kind === 'course' ? (
        <CourseCard course={entry.doc} stats={courseStats[entry.doc.id]} />
      ) : (
        <ExerciseCard exercise={entry.doc} stats={exerciseStats[entry.doc.id]} />
      )}
    </ShelfItem>
  );

  const loading =
    (coursesLoading || exercisesLoading) && courses.length === 0 && books.length === 0 && exercises.length === 0;
  const empty = !loading && all.length === 0;

  return (
    <>
      <HeroSection
        courses={[...publicCourses, ...publicBooks]}
        exercises={publicAll}
        loading={coursesLoading && courses.length === 0}
      />

      <div className="page-container space-y-14 py-12 md:py-14">
        {loading && (
          <Shelf title={t('Nouveautés')}>
            {Array.from({ length: 7 }, (_, index) => (
              <ShelfItem key={index}>
                <ContentCardSkeleton />
              </ShelfItem>
            ))}
          </Shelf>
        )}

        {empty && (
          <EmptyState
            icon={BookOpen}
            title={t('La bibliothèque est encore vide')}
            description={t('Soyez la première personne à déposer un document : il apparaîtra ici pour tout le monde.')}
            action={
              <Button asChild>
                <Link to="/studio?action=publish">{t('Publier un document')}</Link>
              </Button>
            }
          />
        )}

        {publicCourses.length > 0 && (
          <Shelf
            title={t('Nouveautés')}
            description={t('Les derniers cours déposés par la communauté.')}
            linkTo={libraryPath({ kinds: ['course'] })}
            linkLabel={t('Tous les cours')}
          >
            {publicCourses.slice(0, SHELF_SIZE).map((doc) => renderEntry({ kind: 'course', doc }))}
          </Shelf>
        )}

        {recentExams.length > 0 && (
          <Shelf
            title={t('Sujets')}
            description={t('Devoirs, examens, concours, bac : les sujets des années passées, souvent avec leur corrigé.')}
            linkTo={libraryPath({ kinds: ['exam'] })}
            linkLabel={t('Tous les sujets')}
          >
            {recentExams.map((doc) => renderEntry({ kind: 'exercise', doc }))}
          </Shelf>
        )}

        {popular.length >= 3 && (
          <Shelf title={t('Les plus consultés')} description={t('Ce que les autres lisent en ce moment.')}>
            {popular.map(renderEntry)}
          </Shelf>
        )}

        {correctedFirst.length > 0 && (
          <Shelf
            title={t('Exercices corrigés')}
            description={t('Des énoncés avec leur correction, pour s\'entraîner seul.')}
            linkTo={libraryPath({ kinds: ['exercise'] })}
            linkLabel={t('Tous les exercices')}
          >
            {correctedFirst.map((doc) => renderEntry({ kind: 'exercise', doc }))}
          </Shelf>
        )}

        {publicBooks.length > 0 && (
          <Shelf
            title={t('Ouvrages')}
            description={t('Livres, dictionnaires, œuvres, mémoires et modèles partagés par la communauté.')}
            linkTo={libraryPath({ kinds: ['book'] })}
            linkLabel={t('Tous les ouvrages')}
          >
            {publicBooks.slice(0, SHELF_SIZE).map((doc) => renderEntry({ kind: 'course', doc }))}
          </Shelf>
        )}

        {featured.map(({ value, label, entries }) => (
          <Shelf key={value} title={t('En {{value}}', { value: label.toLowerCase() })} linkTo={libraryPath({ disciplines: [value] })} linkLabel={t('Tout voir')}>
            {entries.map(renderEntry)}
          </Shelf>
        ))}

        {!empty && (
          <section aria-labelledby="explorer-matieres">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id="explorer-matieres" className="text-lg md:text-xl">
                  {t('Explorer par matière')}
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {t('Cours, exercices et sujets, rangés par discipline.')}
                </p>
              </div>
              <Button asChild variant="outline" className="rounded-full">
                <Link to="/explore">
                  <Compass className="h-4 w-4" aria-hidden />
                  {t('Tout explorer')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </div>
            <DisciplineShelf groups={groups.slice(0, HOME_DISCIPLINES)} />
          </section>
        )}

        {/* L'application Android */}
        <section className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-surface p-6 sm:flex-row sm:items-center md:p-8">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-border bg-card">
            <BrandMark className="h-10 w-10" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg md:text-xl">{t('SynerZam dans votre poche')}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('L’application Android : toute la bibliothèque et votre compte, sur votre téléphone.')}
            </p>
          </div>
          <Button asChild className="rounded-full">
            <Link to="/application">
              <Smartphone className="h-4 w-4" aria-hidden />
              {t('Télécharger l’application')}
            </Link>
          </Button>
        </section>

        {/* Invitation à contribuer */}
        <section className="overflow-hidden rounded-2xl bg-ink px-6 py-10 text-ink-foreground md:px-12 md:py-14">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <h2 className="text-ink-foreground">{t('Un cours, un exercice ou un sujet dort sur votre ordinateur ?')}</h2>
              <p className="mt-3 text-base leading-relaxed text-ink-foreground/75">
                {t('Déposez-le en quelques minutes. Sa première page devient sa vignette, et vous choisissez s\'il est public ou réservé à ceux qui ont le code d\'accès.')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full">
                <Link to="/studio?action=publish">
                  <Upload className="h-4 w-4" aria-hidden />
                  {t('Publier un document')}
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-ink-foreground/25 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
              >
                <Link to="/exams">
                  {t('Voir les sujets')}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Index;
