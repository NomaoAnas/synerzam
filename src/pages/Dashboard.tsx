import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { statisticsService } from '@/services/statisticsService';
import type { CourseStatistics, ExerciseStatistics, TestStatistics } from '@/types';
import { useExerciseStore } from '@/store/exerciseStore';
import { useTestStore } from '@/store/testStore';
import { Button } from '@/components/ui/button';
import { PublishCourseModal } from '@/components/modals/PublishCourseModal';
import { PublishExerciseModal } from '@/components/modals/PublishExerciseModal';
import { DashboardSidebar } from '@/components/dashboard/DashboardSidebar';
import { OverviewSection } from '@/components/dashboard/OverviewSection';
import { CoursesSection } from '@/components/dashboard/CoursesSection';
import { ExercisesSection } from '@/components/dashboard/ExercisesSection';
import { TestsSection } from '@/components/dashboard/TestsSection';
import { AnalyticsSection } from '@/components/dashboard/AnalyticsSection';
import { Menu, X } from 'lucide-react';

type Section = 'overview' | 'analytics' | 'courses' | 'exercises' | 'tests';

export default function Dashboard() {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [publishCourseOpen, setPublishCourseOpen] = useState(false);
  const [publishExerciseOpen, setPublishExerciseOpen] = useState(false);
  const [allStatistics, setAllStatistics] = useState<{
    courses: Map<string, CourseStatistics>;
    exercises: Map<string, ExerciseStatistics>;
    tests: Map<string, TestStatistics>;
  }>({ courses: new Map(), exercises: new Map(), tests: new Map() });
  
  const { courses, fetchTeacherCourses, loading: coursesLoading } = useCourseStore();
  const { exercises, fetchTeacherExercises, loading: exercisesLoading } = useExerciseStore();
  const { tests, fetchTeacherTests, loading: testsLoading } = useTestStore();

  const currentSection = (searchParams.get('section') || 'overview') as Section;

  useEffect(() => {
    console.log('Dashboard - User:', user);
    console.log('Dashboard - User ID:', user?.id);
    if (user?.id) {
      console.log('Fetching data for teacher:', user.id);
      fetchTeacherCourses(user.id);
      fetchTeacherExercises(user.id);
      fetchTeacherTests(user.id);
    }
  }, [user?.id, fetchTeacherCourses, fetchTeacherExercises, fetchTeacherTests]);

  // Charger les statistiques pour tous les contenus
  useEffect(() => {
    const loadAllStats = async () => {
      const courseStats = new Map<string, CourseStatistics>();
      const exerciseStats = new Map<string, ExerciseStatistics>();
      const testStats = new Map<string, TestStatistics>();

      await Promise.all([
        ...courses.map(async c => {
          const stats = await statisticsService.getCourseStatistics(c.id);
          courseStats.set(c.id, stats);
        }),
        ...exercises.map(async e => {
          const stats = await statisticsService.getExerciseStatistics(e.id);
          exerciseStats.set(e.id, stats);
        }),
        ...tests.map(async t => {
          const stats = await statisticsService.getTestStatistics(t.id);
          testStats.set(t.id, stats);
        })
      ]);

      setAllStatistics({ courses: courseStats, exercises: exerciseStats, tests: testStats });
    };

    if (courses.length > 0 || exercises.length > 0 || tests.length > 0) {
      loadAllStats();
    }
  }, [courses, exercises, tests]);

  useEffect(() => {
    console.log('Dashboard - Courses:', courses);
    console.log('Dashboard - Exercises:', exercises);
    console.log('Dashboard - Tests:', tests);
  }, [courses, exercises, tests]);

  const setSection = (section: Section) => {
    setSearchParams({ section });
    setSidebarOpen(false);
    // Scroll automatique vers le haut du contenu principal
    const mainContent = document.querySelector('main');
    if (mainContent) {
      mainContent.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Stats calculation avec les statistiques séparées
  const stats = {
    totalCourses: courses.length,
    totalExercises: exercises.length,
    totalTests: tests.length,
    totalViews: Array.from(allStatistics.courses.values()).reduce((sum, s) => sum + (s.viewsCount || 0), 0) +
                Array.from(allStatistics.exercises.values()).reduce((sum, s) => sum + (s.viewsCount || 0), 0) +
                Array.from(allStatistics.tests.values()).reduce((sum, s) => sum + (s.viewsCount || 0), 0),
    totalDownloads: Array.from(allStatistics.courses.values()).reduce((sum, s) => sum + (s.downloadCount || 0), 0) +
                    Array.from(allStatistics.exercises.values()).reduce((sum, s) => sum + (s.downloadCount || 0), 0),
    totalLikes: Array.from(allStatistics.courses.values()).reduce((sum, s) => sum + (s.likeCount || 0), 0) +
                Array.from(allStatistics.exercises.values()).reduce((sum, s) => sum + (s.likeCount || 0), 0) +
                Array.from(allStatistics.tests.values()).reduce((sum, s) => sum + (s.likeCount || 0), 0),
    totalParticipants: Array.from(allStatistics.tests.values()).reduce((sum, s) => sum + (s.participantCount || 0), 0),
  };

  const handleCourseSuccess = () => {
    if (user?.id) {
      fetchTeacherCourses(user.id);
    }
  };

  const handleExerciseSuccess = () => {
    if (user?.id) {
      fetchTeacherExercises(user.id);
    }
  };

  return (
    <div className="h-screen flex flex-col bg-violet-50">
      {/* Mobile Header */}
      <div className="lg:hidden flex-shrink-0 bg-white border-b border-border shadow-sm">
        <div className="flex items-center justify-between p-4">
          <h1 className="text-xl font-bold text-violet-600">
            Tableau de bord
          </h1>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="lg:hidden"
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        <PublishCourseModal 
          open={publishCourseOpen} 
          onOpenChange={setPublishCourseOpen}
          onSuccess={handleCourseSuccess}
        />
        <PublishExerciseModal 
          open={publishExerciseOpen} 
          onOpenChange={setPublishExerciseOpen}
          onSuccess={handleExerciseSuccess}
        />

        {/* Sidebar Component */}
        <DashboardSidebar
          currentSection={currentSection}
          coursesCount={courses.length}
          exercisesCount={exercises.length}
          testsCount={tests.length}
          onSectionChange={setSection}
          sidebarOpen={sidebarOpen}
          onCloseSidebar={() => setSidebarOpen(false)}
        />

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-20 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content - Scrollable */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 bg-violet-50">
          <div className="max-w-7xl mx-auto">
            {/* Overview Section */}
            {currentSection === 'overview' && (
              <OverviewSection
                userName={user?.firstName}
                stats={stats}
                courses={courses}
                exercises={exercises}
                tests={tests}
              />
            )}

            {/* Analytics Section */}
            {currentSection === 'analytics' && user?.id && (
              <AnalyticsSection userId={user.id} />
            )}

            {/* Courses Section */}
            {currentSection === 'courses' && (
              <CoursesSection
                courses={courses}
                loading={coursesLoading}
                onPublishCourse={() => setPublishCourseOpen(true)}
              />
            )}

            {/* Exercises Section */}
            {currentSection === 'exercises' && (
              <ExercisesSection
                exercises={exercises}
                loading={exercisesLoading}
                onPublishExercise={() => setPublishExerciseOpen(true)}
              />
            )}

            {/* Tests Section */}
            {currentSection === 'tests' && (
              <TestsSection
                tests={tests}
                loading={testsLoading}
                onPublishTest={() => navigate('/dashboard/publish-test')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
