import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer } from 'firebase/firestore';
import { ArrowRight, BookOpen, Upload } from 'lucide-react';
import { db } from '@/services/firebase';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { HeroSection, type HeroStats } from '@/components/home/HeroSection';
import { DisciplineShelf, type DisciplineGroup } from '@/components/home/DisciplineShelf';
import { Shelf, ShelfItem } from '@/components/documents/Shelf';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { ContentCardSkeleton } from '@/components/common/ContentCardSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { DISCIPLINES } from '@/lib/content';
import { examLabel, isExam } from '@/lib/exams';
import { resolveThumbnail } from '@/lib/thumbnails';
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
  const publicAll = useMemo(() => exercises.filter((e) => e.visibility !== 'private'), [exercises]);
  const publicExercises = useMemo(() => publicAll.filter((e) => !isExam(e)), [publicAll]);
  const publicExams = useMemo(() => publicAll.filter(isExam), [publicAll]);

  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => publicCourses.map((c) => c.id), [publicCourses]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => publicAll.map((e) => e.id), [publicAll]),
  );

  const all: Entry[] = useMemo(
    () => [
      ...publicCourses.map((doc) => ({ kind: 'course' as const, doc })),
      ...publicAll.map((doc) => ({ kind: 'exercise' as const, doc })),
    ],
    [publicCourses, publicAll],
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

  // Contenu de chaque matière : décompte par type et quelques pages pour l'aperçu
  const groups: DisciplineGroup[] = useMemo(() => {
    const byDiscipline = new Map<string, DisciplineGroup>();
    for (const { value } of DISCIPLINES) {
      byDiscipline.set(value, { value, counts: { courses: 0, exercises: 0, exams: 0 }, samples: [] });
    }
    for (const entry of all) {
      const group = byDiscipline.get(entry.doc.discipline);
      if (!group) continue;
      if (entry.kind === 'course') group.counts.courses += 1;
      else if (isExam(entry.doc)) group.counts.exams += 1;
      else group.counts.exercises += 1;
      group.samples.push({
        id: entry.doc.id,
        title: entry.doc.title,
        typeFile: entry.doc.typeFile,
        thumbnail: resolveThumbnail(entry.doc),
        examLabel: entry.kind === 'exercise' && isExam(entry.doc) ? examLabel(entry.doc.exam) : undefined,
      });
    }
    const total = (g: DisciplineGroup) => g.counts.courses + g.counts.exercises + g.counts.exams;
    return [...byDiscipline.values()]
      .map((group) => ({
        ...group,
        // Les vraies vignettes d'abord : elles font un meilleur aperçu
        samples: [...group.samples].sort((a, b) => Number(Boolean(b.thumbnail)) - Number(Boolean(a.thumbnail))),
      }))
      .filter((group) => group.value !== 'autre' || total(group) > 0)
      .sort((a, b) => total(b) - total(a));
  }, [all]);

  // Un rayon pour chacune des deux matières les mieux fournies
  const featured = useMemo(
    () =>
      groups
        .filter((g) => g.value !== 'autre' && g.counts.courses + g.counts.exercises + g.counts.exams >= 3)
        .slice(0, 2)
        .map((g) => ({
          value: g.value,
          label: DISCIPLINES.find((d) => d.value === g.value)?.label ?? g.value,
          entries: all.filter(({ doc }) => doc.discipline === g.value).slice(0, SHELF_SIZE),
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

        {recentExams.length > 0 && (
          <Shelf
            title="Sujets d'examen"
            description="Bac, brevet, concours : les épreuves des sessions passées, souvent avec leur corrigé."
            linkTo="/exams"
            linkLabel="Tous les sujets"
          >
            {recentExams.map((doc) => renderEntry({ kind: 'exercise', doc }))}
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
          <Shelf key={value} title={`En ${label.toLowerCase()}`} linkTo={`/courses?discipline=${value}`} linkLabel="Tout voir">
            {entries.map(renderEntry)}
          </Shelf>
        ))}

        {!empty && (
          <section aria-labelledby="explorer-matieres">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="explorer-matieres" className="text-lg md:text-xl">
                  Explorer par matière
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Cours, exercices et sujets d'examen, rangés par discipline.
                </p>
              </div>
            </div>
            <DisciplineShelf groups={groups} />
          </section>
        )}

        {/* Invitation à contribuer */}
        <section className="overflow-hidden rounded-2xl bg-ink px-6 py-10 text-ink-foreground md:px-12 md:py-14">
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
            <div className="max-w-2xl">
              <h2 className="text-ink-foreground">Un cours, un exercice ou un sujet dort sur votre ordinateur ?</h2>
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
                <Link to="/exams">
                  Voir les sujets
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
