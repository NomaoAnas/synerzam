import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PublishCourseModal } from '@/components/modals/PublishCourseModal';
import { PublishExerciseModal } from '@/components/modals/PublishExerciseModal';
import { PublishChoiceDialog } from '@/components/modals/PublishChoiceDialog';
import { DashboardSidebar, type DashboardSection } from '@/components/dashboard/DashboardSidebar';
import { OverviewSection } from '@/components/dashboard/OverviewSection';
import { CoursesSection } from '@/components/dashboard/CoursesSection';
import { ExercisesSection } from '@/components/dashboard/ExercisesSection';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { useThumbnailBackfill } from '@/hooks/useThumbnailBackfill';
import { isExam } from '@/lib/exams';

const SECTIONS: DashboardSection[] = ['overview', 'courses', 'exercises', 'exams'];

export default function Dashboard() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [publishCourseOpen, setPublishCourseOpen] = useState(false);
  const [publishExerciseOpen, setPublishExerciseOpen] = useState(false);
  const [publishExamOpen, setPublishExamOpen] = useState(false);

  const { teacherCourses: courses, fetchTeacherCourses, loading: coursesLoading } = useCourseStore();
  const { teacherExercises: allExercises, fetchTeacherExercises, loading: exercisesLoading } = useExerciseStore();

  // Vignettes des PDF publiés avant que leur génération ne soit automatique
  useThumbnailBackfill(courses, allExercises);

  // Exercices et sujets d'examen partagent une collection ; on les sépare ici.
  const exercises = useMemo(() => allExercises.filter((exercise) => !isExam(exercise)), [allExercises]);
  const exams = useMemo(() => allExercises.filter(isExam), [allExercises]);

  const requested = searchParams.get('section') as DashboardSection | null;
  const section: DashboardSection = requested && SECTIONS.includes(requested) ? requested : 'overview';

  const refresh = useCallback(() => {
    if (!user?.id) return;
    fetchTeacherCourses(user.id);
    fetchTeacherExercises(user.id);
  }, [user?.id, fetchTeacherCourses, fetchTeacherExercises]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Le reste du site renvoie ici avec ?action=publish, et éventuellement
  // &type=course|exercise|exam pour ouvrir directement le bon formulaire.
  useEffect(() => {
    if (searchParams.get('action') !== 'publish') return;
    const type = searchParams.get('type');
    if (type === 'course') setPublishCourseOpen(true);
    else if (type === 'exercise') setPublishExerciseOpen(true);
    else if (type === 'exam') setPublishExamOpen(true);
    else setChoiceOpen(true);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('action');
        next.delete('type');
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams]);

  const courseStats = useContentStats(
    'courseStatistics',
    useMemo(() => courses.map((course) => course.id), [courses]),
  );
  const exerciseStats = useContentStats(
    'exerciseStatistics',
    useMemo(() => allExercises.map((exercise) => exercise.id), [allExercises]),
  );

  const goTo = (next: DashboardSection) => {
    setSearchParams({ section: next });
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      <DashboardSidebar
        currentSection={section}
        coursesCount={courses.length}
        exercisesCount={exercises.length}
        examsCount={exams.length}
        onSectionChange={goTo}
        sidebarOpen={sidebarOpen}
        onCloseSidebar={() => setSidebarOpen(false)}
      />

      <div className="min-w-0 flex-1">
        <div className="border-b border-border px-4 py-3 lg:hidden">
          <Button variant="outline" size="sm" onClick={() => setSidebarOpen(true)}>
            <Menu className="h-4 w-4" aria-hidden />
            Sections
          </Button>
        </div>

        <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
          {section === 'overview' && (
            <OverviewSection
              userName={user?.firstName}
              courses={courses}
              exercises={allExercises}
              courseStats={courseStats}
              exerciseStats={exerciseStats}
              onPublish={() => setChoiceOpen(true)}
            />
          )}

          {section === 'courses' && (
            <CoursesSection
              courses={courses}
              loading={coursesLoading && courses.length === 0}
              stats={courseStats}
              onPublishCourse={() => setPublishCourseOpen(true)}
              onChanged={refresh}
            />
          )}

          {section === 'exercises' && (
            <ExercisesSection
              exercises={exercises}
              loading={exercisesLoading && allExercises.length === 0}
              stats={exerciseStats}
              onPublishExercise={() => setPublishExerciseOpen(true)}
              onChanged={refresh}
            />
          )}

          {section === 'exams' && (
            <ExercisesSection
              variant="exam"
              exercises={exams}
              loading={exercisesLoading && allExercises.length === 0}
              stats={exerciseStats}
              onPublishExercise={() => setPublishExamOpen(true)}
              onChanged={refresh}
            />
          )}
        </div>
      </div>

      <PublishChoiceDialog
        open={choiceOpen}
        onOpenChange={setChoiceOpen}
        onChoose={(kind) => {
          setChoiceOpen(false);
          if (kind === 'course') setPublishCourseOpen(true);
          else if (kind === 'exam') setPublishExamOpen(true);
          else setPublishExerciseOpen(true);
        }}
      />

      <PublishCourseModal
        open={publishCourseOpen}
        onOpenChange={setPublishCourseOpen}
        onSuccess={() => {
          refresh();
          goTo('courses');
        }}
      />
      <PublishExerciseModal
        open={publishExerciseOpen}
        onOpenChange={setPublishExerciseOpen}
        onSuccess={() => {
          refresh();
          goTo('exercises');
        }}
      />
      <PublishExerciseModal
        kind="exam"
        open={publishExamOpen}
        onOpenChange={setPublishExamOpen}
        onSuccess={() => {
          refresh();
          goTo('exams');
        }}
      />
    </div>
  );
}
