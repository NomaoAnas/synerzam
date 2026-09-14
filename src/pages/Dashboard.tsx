import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PublishCourseModal } from '@/components/modals/PublishCourseModal';
import { PublishExerciseModal } from '@/components/modals/PublishExerciseModal';
import { PublishChoiceDialog, type PublishKind } from '@/components/modals/PublishChoiceDialog';
import { StudioSidebar } from '@/components/studio/StudioSidebar';
import { StudioTopbar } from '@/components/studio/StudioTopbar';
import { STUDIO_SECTIONS, isStudioSection, type StudioSection } from '@/components/studio/sections';
import { OverviewSection } from '@/components/dashboard/OverviewSection';
import { PersonalLibrarySection } from '@/components/dashboard/PersonalLibrarySection';
import { CoursesSection } from '@/components/dashboard/CoursesSection';
import { ExercisesSection } from '@/components/dashboard/ExercisesSection';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { useThumbnailBackfill } from '@/hooks/useThumbnailBackfill';
import { isExam } from '@/lib/exams';
import { pendingDraft } from '@/lib/publishDraft';
import type { ContentVisibility } from '@/types';

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

const PUBLISH_KINDS: PublishKind[] = ['course', 'exercise', 'exam', 'book'];

/**
 * Studio : l'espace de travail de l'auteur.
 *
 * Une application à part, sans la navigation du site public : un menu
 * latéral (vue d'ensemble, bibliothèque personnelle, cours, exercices,
 * sujets, ouvrages), un en-tête qui porte le titre de la section et l'action
 * de publication, et les documents en cartes.
 */
export default function Studio() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [menuOpen, setMenuOpen] = useState(false);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [publishCourseOpen, setPublishCourseOpen] = useState(false);
  const [publishExerciseOpen, setPublishExerciseOpen] = useState(false);
  const [publishExamOpen, setPublishExamOpen] = useState(false);
  const [publishBookOpen, setPublishBookOpen] = useState(false);
  /** « personal » quand on ajoute depuis Ma bibliothèque. */
  const [publishVisibility, setPublishVisibility] = useState<ContentVisibility | undefined>();

  const {
    teacherCourses: courses,
    teacherBooks: books,
    fetchTeacherCourses,
    loading: coursesLoading,
  } = useCourseStore();
  const { teacherExercises: allExercises, fetchTeacherExercises, loading: exercisesLoading } = useExerciseStore();

  // Cours et ouvrages partagent une collection et ses statistiques.
  const allCourses = useMemo(() => [...courses, ...books], [courses, books]);

  // Vignettes des PDF publiés avant que leur génération ne soit automatique
  useThumbnailBackfill(allCourses, allExercises);

  // Exercices et sujets partagent une collection ; on les sépare ici.
  const exercises = useMemo(() => allExercises.filter((exercise) => !isExam(exercise)), [allExercises]);
  const exams = useMemo(() => allExercises.filter(isExam), [allExercises]);
  const personalCount = useMemo(
    () => [...allCourses, ...allExercises].filter((doc) => doc.visibility === 'personal').length,
    [allCourses, allExercises],
  );

  const requested = searchParams.get('section');
  const section: StudioSection = isStudioSection(requested) ? requested : 'overview';
  const meta = STUDIO_SECTIONS.find(({ id }) => id === section) ?? STUDIO_SECTIONS[0];

  const refresh = useCallback(() => {
    if (!user?.id) return;
    fetchTeacherCourses(user.id);
    fetchTeacherExercises(user.id);
  }, [user?.id, fetchTeacherCourses, fetchTeacherExercises]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const openPublish = useCallback((kind?: PublishKind, visibility?: ContentVisibility) => {
    setPublishVisibility(visibility);
    if (kind === 'course') setPublishCourseOpen(true);
    else if (kind === 'exercise') setPublishExerciseOpen(true);
    else if (kind === 'exam') setPublishExamOpen(true);
    else if (kind === 'book') setPublishBookOpen(true);
    else setChoiceOpen(true);
  }, []);

  // Un formulaire laissé en cours (page actualisée, onglet fermé) se rouvre
  // tel quel : le formulaire restaure lui-même la saisie.
  useEffect(() => {
    const draft = pendingDraft();
    if (draft) openPublish(draft);
  }, [openPublish]);

  // Le site renvoie ici avec ?action=publish, et éventuellement
  // &type=course|exercise|exam|book pour ouvrir directement le bon formulaire.
  useEffect(() => {
    if (searchParams.get('action') !== 'publish') return;
    const type = searchParams.get('type') as PublishKind | null;
    openPublish(type && PUBLISH_KINDS.includes(type) ? type : undefined);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('action');
        next.delete('type');
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams, openPublish]);

  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => allCourses.map((course) => course.id), [allCourses]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => allExercises.map((exercise) => exercise.id), [allExercises]),
  );

  const goTo = (next: StudioSection) => {
    setSearchParams(next === 'overview' ? {} : { section: next });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Après une publication : la section du document, ou Ma bibliothèque si
  // c'est de là que l'ajout est parti.
  const afterPublish = (target: StudioSection) => {
    refresh();
    goTo(publishVisibility === 'personal' ? 'library' : target);
  };

  // L'action de l'en-tête suit la section : on crée ce que l'on regarde.
  const publish: Record<StudioSection, { label: string; kind?: PublishKind; visibility?: ContentVisibility }> = {
    overview: { label: 'Publier' },
    library: { label: 'Ajouter', visibility: 'personal' },
    courses: { label: 'Nouveau cours', kind: 'course' },
    exercises: { label: 'Nouvel exercice', kind: 'exercise' },
    exams: { label: 'Nouveau sujet', kind: 'exam' },
    books: { label: 'Nouvel ouvrage', kind: 'book' },
  };

  const subtitle: Record<StudioSection, string> = {
    overview: plural(allCourses.length + allExercises.length, 'document publié', 'documents publiés'),
    library:
      personalCount === 0
        ? 'Visible par vous seul'
        : plural(personalCount, 'document, visible par vous seul', 'documents, visibles par vous seul'),
    courses: plural(courses.length, 'cours publié', 'cours publiés'),
    exercises: plural(exercises.length, 'exercice publié', 'exercices publiés'),
    exams: plural(exams.length, 'sujet publié', 'sujets publiés'),
    books: plural(books.length, 'ouvrage', 'ouvrages'),
  };

  const loading = (coursesLoading || exercisesLoading) && allCourses.length === 0 && allExercises.length === 0;

  return (
    <div className="flex min-h-screen bg-surface">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground"
      >
        Aller au contenu
      </a>

      <StudioSidebar
        current={section}
        counts={{
          library: personalCount,
          courses: courses.length,
          exercises: exercises.length,
          exams: exams.length,
          books: books.length,
        }}
        onChange={goTo}
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <StudioTopbar
          title={meta.title}
          subtitle={subtitle[section]}
          publishLabel={publish[section].label}
          onPublish={() => openPublish(publish[section].kind, publish[section].visibility)}
          onOpenMenu={() => setMenuOpen(true)}
        />

        <main id="contenu" key={section} className="flex-1 animate-page-in px-4 py-8 sm:px-6 lg:px-10">
          <div className="mx-auto w-full max-w-7xl">
            {section === 'overview' && (
              <OverviewSection
                userName={user?.firstName}
                courses={allCourses}
                exercises={allExercises}
                courseStats={courseStats}
                exerciseStats={exerciseStats}
                onPublish={openPublish}
              />
            )}

            {section === 'library' && (
              <PersonalLibrarySection
                courses={allCourses}
                exercises={allExercises}
                courseStats={courseStats}
                exerciseStats={exerciseStats}
                loading={loading}
                onAdd={() => openPublish(undefined, 'personal')}
                onChanged={refresh}
              />
            )}

            {section === 'courses' && (
              <CoursesSection
                courses={courses}
                loading={loading}
                stats={courseStats}
                onPublishCourse={() => openPublish('course')}
                onChanged={refresh}
              />
            )}

            {section === 'exercises' && (
              <ExercisesSection
                exercises={exercises}
                loading={loading}
                stats={exerciseStats}
                onPublishExercise={() => openPublish('exercise')}
                onChanged={refresh}
              />
            )}

            {section === 'exams' && (
              <ExercisesSection
                variant="exam"
                exercises={exams}
                loading={loading}
                stats={exerciseStats}
                onPublishExercise={() => openPublish('exam')}
                onChanged={refresh}
              />
            )}

            {section === 'books' && (
              <CoursesSection
                variant="book"
                courses={books}
                loading={loading}
                stats={courseStats}
                onPublishCourse={() => openPublish('book')}
                onChanged={refresh}
              />
            )}
          </div>
        </main>
      </div>

      <PublishChoiceDialog
        open={choiceOpen}
        onOpenChange={setChoiceOpen}
        onChoose={(kind) => {
          setChoiceOpen(false);
          openPublish(kind, publishVisibility);
        }}
      />

      <PublishCourseModal
        open={publishCourseOpen}
        onOpenChange={setPublishCourseOpen}
        defaultVisibility={publishVisibility}
        onSuccess={() => afterPublish('courses')}
      />
      <PublishExerciseModal
        open={publishExerciseOpen}
        onOpenChange={setPublishExerciseOpen}
        defaultVisibility={publishVisibility}
        onSuccess={() => afterPublish('exercises')}
      />
      <PublishExerciseModal
        kind="exam"
        open={publishExamOpen}
        onOpenChange={setPublishExamOpen}
        defaultVisibility={publishVisibility}
        onSuccess={() => afterPublish('exams')}
      />
      <PublishCourseModal
        kind="book"
        open={publishBookOpen}
        onOpenChange={setPublishBookOpen}
        defaultVisibility={publishVisibility}
        onSuccess={() => afterPublish('books')}
      />
    </div>
  );
}
