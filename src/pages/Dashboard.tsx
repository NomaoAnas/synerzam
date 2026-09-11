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

const SECTIONS: DashboardSection[] = ['overview', 'courses', 'exercises'];

export default function Dashboard() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [choiceOpen, setChoiceOpen] = useState(false);
  const [publishCourseOpen, setPublishCourseOpen] = useState(false);
  const [publishExerciseOpen, setPublishExerciseOpen] = useState(false);

  const { teacherCourses: courses, fetchTeacherCourses, loading: coursesLoading } = useCourseStore();
  const { teacherExercises: exercises, fetchTeacherExercises, loading: exercisesLoading } = useExerciseStore();

  // Vignettes des PDF publiés avant que leur génération ne soit automatique
  useThumbnailBackfill(courses, exercises);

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

  // La barre de navigation renvoie ici avec ?action=publish
  useEffect(() => {
    if (searchParams.get('action') !== 'publish') return;
    setChoiceOpen(true);
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('action');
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
    useMemo(() => exercises.map((exercise) => exercise.id), [exercises]),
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
              exercises={exercises}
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
              loading={exercisesLoading && exercises.length === 0}
              stats={exerciseStats}
              onPublishExercise={() => setPublishExerciseOpen(true)}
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
    </div>
  );
}
