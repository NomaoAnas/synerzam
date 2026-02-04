import { useEffect } from 'react';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { TestCard } from '@/components/cards/TestCard';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useTestStore } from '@/store/testStore';
import { BookOpen, FileEdit, ClipboardList, Users } from 'lucide-react';
import { HeroSection } from '@/components/home/HeroSection';
import { ContentSection } from '@/components/home/ContentSection';
import { CTASection } from '@/components/home/CTASection';

const stats = [
  { icon: BookOpen, label: 'Cours', value: '150+', color: 'text-primary' },
  { icon: FileEdit, label: 'Exercices', value: '500+', color: 'text-secondary' },
  { icon: ClipboardList, label: 'Tests', value: '200+', color: 'text-success' },
  { icon: Users, label: 'Utilisateurs', value: '5000+', color: 'text-warning' },
];

const Index = () => {
  const { courses, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();
  const { tests, fetchPublicTests } = useTestStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
    fetchPublicTests();
  }, [fetchPublicCourses, fetchPublicExercises, fetchPublicTests]);

  // Get the 3 most recent items
  const recentCourses = courses.slice(0, 3);
  const recentExercises = exercises.slice(0, 3);
  const recentTests = tests.slice(0, 3);

  return (
    <div className="flex flex-col bg-gradient-to-b from-purple-50 via-purple-25 to-white min-h-screen">
      {/* Hero Section with Stats */}
      <HeroSection stats={stats} />

      {/* Recent Courses */}
      {recentCourses.length > 0 && (
        <ContentSection
          title="Cours récents"
          description="Découvrez les derniers cours publiés par nos enseignants"
          linkTo="/courses"
          linkText="Voir tous les cours"
          bgClass="bg-transparent"
        >
          {recentCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </ContentSection>
      )}

      {/* Recent Exercises */}
      {recentExercises.length > 0 && (
        <ContentSection
          title="Exercices corrigés"
          description="Pratiquez avec des exercices accompagnés de corrections détaillées"
          linkTo="/exercises"
          linkText="Voir tous les exercices"
          bgClass="bg-transparent"
        >
          {recentExercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          ))}
        </ContentSection>
      )}

      {/* Recent Tests */}
      {recentTests.length > 0 && (
        <ContentSection
          title="Tests en ligne"
          description="Évaluez vos connaissances avec nos QCM interactifs"
          linkTo="/tests"
          linkText="Voir tous les tests"
          bgClass="bg-transparent"
        >
          {recentTests.map((test) => (
            <TestCard key={test.id} test={test} />
          ))}
        </ContentSection>
      )}

      
    </div>
  );
};

export default Index;
