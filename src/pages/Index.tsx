import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer } from 'firebase/firestore';
import { ArrowRight, BookOpen, Upload } from 'lucide-react';
import { db } from '@/services/firebase';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { HeroSection, type HeroStats } from '@/components/home/HeroSection';
import { DisciplineShelf } from '@/components/home/DisciplineShelf';
import { Shelf, ShelfItem } from '@/components/documents/Shelf';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { ContentCardSkeleton } from '@/components/common/ContentCardSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { DISCIPLINES } from '@/lib/content';
import type { Course, Exercise } from '@/types';

type Entry = { kind: 'course'; doc: Course } | { kind: 'exercise'; doc: Exercise };

const SHELF_SIZE = 12;

const Index = () => {
  const { courses, fetchPublicCourses, loading: coursesLoading } = useCourseStore();
  const { exercises, fetchPublicExercises, loading: exercisesLoading } = useExerciseStore();
  const [stats, setStats] = useState<HeroStats>();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  useEffect(() => {
    const loadCounts = async () => {
      try {
        const [coursesCount, exercisesCount, usersCount] = await Promise.all([
          getCountFromServer(collection(db, 'courses')),
          getCountFromServer(collection(db, 'exercises')),
          getCountFromServer(collection(db, 'users')),
        ]);
        setStats({
          documents: coursesCount.data().count + exercisesCount.data().count,
          contributors: usersCount.data().count,
        });
      } catch (error) {
        // Les chiffres sont facultatifs : on les masque plutôt que d'échouer.
        console.error('Chargement des compteurs impossible', error);
      }
    };
    loadCounts();
  }, []);

  // La vitrine ne montre que ce que tout le monde peut ouvrir.
  const publicCourses = useMemo(() => courses.filter((c) => c.visibility !== 'private'), [courses]);
  const publicExercises = useMemo(() => exercises.filter((e) => e.visibility !== 'private'), [exercises]);

  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => publicCourses.map((c) => c.id), [publicCourses]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => publicExercises.map((e) => e.id), [publicExercises]),
  );

  const all: Entry[] = useMemo(
    () => [
      ...publicCourses.map((doc) => ({ kind: 'course' as const, doc })),
      ...publicExercises.map((doc) => ({ kind: 'exercise' as const, doc })),
    ],
    [publicCourses, publicExercises],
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

  // Exercices : ceux qui ont une correction passent devant.
  const correctedFirst = useMemo(
    () => [...publicExercises].sort((a, b) => Number(b.hasCorrection) - Number(a.hasCorrection)).slice(0, SHELF_SIZE),
    [publicExercises],
  );

  // Décompte par matière, cours et exercices confondus
  const disciplineCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const { doc } of all) counts[doc.discipline] = (counts[doc.discipline] ?? 0) + 1;
    return counts;
  }, [all]);

  // Un rayon pour chacune des deux matières les mieux fournies
  const featured = useMemo(
    () =>
      DISCIPLINES.filter((d) => d.value !== 'autre' && (disciplineCounts[d.value] ?? 0) >= 3)
        .sort((a, b) => (disciplineCounts[b.value] ?? 0) - (disciplineCounts[a.value] ?? 0))
        .slice(0, 2)
        .map((d) => ({ ...d, entries: all.filter(({ doc }) => doc.discipline === d.value).slice(0, SHELF_SIZE) })),
    [all, disciplineCounts],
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

  const loading = (coursesLoading || exercisesLoading) && courses.length === 0 && exercises.length === 0;
  const empty = !loading && all.length === 0;

  return (
    <>
      <HeroSection stats={stats} courses={courses} />

      <div className="page-container space-y-14 py-12 md:py-14">
        {loading && (
          <Shelf title="Nouveautés">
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
            title="La bibliothèque est encore vide"
            description="Soyez la première personne à déposer un document : il apparaîtra ici pour tout le monde."
            action={
              <Button asChild>
                <Link to="/dashboard?action=publish">Publier un document</Link>
              </Button>
            }
          />
        )}

        {publicCourses.length > 0 && (
          <Shelf
            title="Nouveautés"
            description="Les derniers cours déposés par la communauté."
            linkTo="/courses"
            linkLabel="Tous les cours"
          >
            {publicCourses.slice(0, SHELF_SIZE).map((doc) => renderEntry({ kind: 'course', doc }))}
          </Shelf>
        )}

        {popular.length >= 3 && (
          <Shelf title="Les plus consultés" description="Ce que les autres lisent en ce moment.">
            {popular.map(renderEntry)}
          </Shelf>
        )}

        {correctedFirst.length > 0 && (
          <Shelf
            title="Exercices corrigés"
            description="Des énoncés avec leur correction, pour s'entraîner seul."
            linkTo="/exercises"
            linkLabel="Tous les exercices"
          >
            {correctedFirst.map((doc) => renderEntry({ kind: 'exercise', doc }))}
          </Shelf>
        )}

        {featured.map(({ value, label, entries }) => (
          <Shelf
            key={value}
            title={`En ${label.toLowerCase()}`}
            linkTo={`/courses?discipline=${value}`}
            linkLabel={`Tout ${label.toLowerCase().startsWith('h') || /^[aeiou]/i.test(label) ? "l'" : 'le '}rayon`}
          >
            {entries.map(renderEntry)}
          </Shelf>
        ))}

        {!empty && (
          <section aria-labelledby="explorer-matieres">
            <h2 id="explorer-matieres" className="mb-4 text-lg md:text-xl">
              Explorer par matière
            </h2>
            <DisciplineShelf counts={disciplineCounts} />
          </section>
        )}

        {/* Invitation à contribuer */}
        <section className="overflow-hidden rounded-2xl bg-ink px-6 py-10 text-ink-foreground md:px-12 md:py-14">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <h2 className="text-ink-foreground">Un document utile dort sur votre ordinateur ?</h2>
              <p className="mt-3 text-base leading-relaxed text-ink-foreground/75">
                Déposez-le en quelques minutes. Sa première page devient sa vignette, et vous choisissez s'il
                est public ou réservé à ceux qui ont le code d'accès.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full">
                <Link to="/dashboard?action=publish">
                  <Upload className="h-4 w-4" aria-hidden />
                  Publier un document
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-ink-foreground/25 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
              >
                <Link to="/courses">
                  Parcourir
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
