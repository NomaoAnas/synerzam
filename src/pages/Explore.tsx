import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, FileEdit, GraduationCap, type LucideIcon } from 'lucide-react';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { DisciplineShelf } from '@/components/home/DisciplineShelf';
import { buildDisciplineGroups, groupTotal } from '@/lib/disciplineGroups';
import { EXAM_TYPES, isExam } from '@/lib/exams';
import { countExamFacets } from '@/lib/facets';
import { formatCount } from '@/lib/content';

/**
 * Explorer : l'annuaire complet du fonds. Les trois familles de documents,
 * toutes les matières avec ce qu'elles contiennent, et les sujets rangés par
 * épreuve.
 */
const Explore = () => {
  const { courses, fetchPublicCourses, loading: coursesLoading } = useCourseStore();
  const { exercises, fetchPublicExercises, loading: exercisesLoading } = useExerciseStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
  }, [fetchPublicCourses, fetchPublicExercises]);

  const publicCourses = useMemo(() => courses.filter((c) => c.visibility !== 'private'), [courses]);
  const publicAll = useMemo(() => exercises.filter((e) => e.visibility !== 'private'), [exercises]);
  const exercisesOnly = useMemo(() => publicAll.filter((e) => !isExam(e)), [publicAll]);
  const exams = useMemo(() => publicAll.filter(isExam), [publicAll]);

  const groups = useMemo(() => buildDisciplineGroups(publicCourses, publicAll), [publicCourses, publicAll]);
  const examCounts = useMemo(() => countExamFacets(exams).types, [exams]);

  const loading = (coursesLoading || exercisesLoading) && courses.length === 0 && exercises.length === 0;
  const filled = groups.filter((group) => groupTotal(group) > 0).length;

  const families: { to: string; label: string; description: string; icon: LucideIcon; count: number }[] = [
    {
      to: '/courses',
      label: 'Cours',
      description: 'Supports de leçon, synthèses, fiches de révision.',
      icon: BookOpen,
      count: publicCourses.length,
    },
    {
      to: '/exercises',
      label: 'Exercices',
      description: 'Des énoncés à travailler, souvent avec leur correction.',
      icon: FileEdit,
      count: exercisesOnly.length,
    },
    {
      to: '/exams',
      label: "Sujets d'examen",
      description: 'Bac, brevet, concours : les épreuves des sessions passées.',
      icon: GraduationCap,
      count: exams.length,
    },
  ];

  return (
    <div className="page-container py-8 md:py-10">
      <nav aria-label="Fil d'Ariane" className="text-sm text-muted-foreground">
        <Link to="/" className="transition-colors hover:text-foreground">
          Accueil
        </Link>
        <span className="mx-2" aria-hidden>
          /
        </span>
        <span className="text-foreground">Explorer</span>
      </nav>

      <header className="mt-3">
        <h1>Explorer</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Tout le fonds, rangé par famille de documents, par matière et par épreuve.
        </p>
      </header>

      {/* Familles de documents */}
      <section aria-labelledby="familles" className="mt-8">
        <h2 id="familles" className="sr-only">
          Familles de documents
        </h2>
        <ul className="grid gap-3 sm:grid-cols-3">
          {families.map(({ to, label, description, icon: Icon, count }) => (
            <li key={to}>
              <Link
                to={to}
                className="group flex h-full items-start gap-4 rounded-xl border border-border bg-card p-5 transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-warm-md"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold transition-colors group-hover:text-primary">{label}</span>
                    <span className="font-numeric text-sm text-muted-foreground">
                      {loading ? '…' : formatCount(count)}
                    </span>
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Toutes les matières */}
      <section aria-labelledby="matieres" className="mt-12">
        <div className="mb-5">
          <h2 id="matieres" className="text-lg md:text-xl">
            Matières
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {loading
              ? 'Chargement des matières…'
              : `${filled} ${filled > 1 ? 'matières contiennent' : 'matière contient'} déjà des documents.`}
          </p>
        </div>

        {loading ? (
          <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4" aria-hidden>
            {Array.from({ length: 8 }, (_, index) => (
              <li key={index} className="h-[9.5rem] animate-pulse rounded-xl bg-muted" />
            ))}
          </ul>
        ) : (
          <DisciplineShelf groups={groups} />
        )}
      </section>

      {/* Sujets par épreuve */}
      {exams.length > 0 && (
        <section aria-labelledby="epreuves" className="mt-12">
          <div className="mb-5">
            <h2 id="epreuves" className="text-lg md:text-xl">
              Sujets par épreuve
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Les sujets des sessions passées, rangés par type d'examen.
            </p>
          </div>
          <ul className="flex flex-wrap gap-2">
            {EXAM_TYPES.filter((type) => examCounts[type.value]).map(({ value, label }) => (
              <li key={value}>
                <Link
                  to={`/exams?examen=${value}`}
                  className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/20 hover:shadow-warm-md"
                >
                  <GraduationCap className="h-4 w-4 text-muted-foreground" aria-hidden />
                  {label}
                  <span className="font-numeric text-xs text-muted-foreground">{examCounts[value]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

export default Explore;
