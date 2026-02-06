import { useEffect, useState } from 'react';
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
import { collection, getCountFromServer } from 'firebase/firestore';
import { db } from '@/services/firebase';

const Index = () => {
  const { courses, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();
  const { tests, fetchPublicTests } = useTestStore();
  
  const [stats, setStats] = useState([
    { icon: BookOpen, label: 'Cours', value: 0, color: 'text-primary' },
    { icon: FileEdit, label: 'Exercices', value: 0, color: 'text-secondary' },
    { icon: ClipboardList, label: 'Tests', value: 0, color: 'text-success' },
    { icon: Users, label: 'Utilisateurs', value: 0, color: 'text-warning' },
  ]);

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
    fetchPublicTests();
    
    // Récupérer les statistiques depuis Firestore
    const fetchStats = async () => {
      try {
        const [coursesSnap, exercisesSnap, testsSnap, usersSnap] = await Promise.all([
          getCountFromServer(collection(db, 'courses')),
          getCountFromServer(collection(db, 'exercises')),
          getCountFromServer(collection(db, 'tests')),
          getCountFromServer(collection(db, 'users')),
        ]);

        setStats([
          { icon: BookOpen, label: 'Cours', value: coursesSnap.data().count, color: 'text-primary' },
          { icon: FileEdit, label: 'Exercices', value: exercisesSnap.data().count, color: 'text-secondary' },
          { icon: ClipboardList, label: 'Tests', value: testsSnap.data().count, color: 'text-success' },
          { icon: Users, label: 'Utilisateurs', value: usersSnap.data().count, color: 'text-warning' },
        ]);
      } catch (error) {
        console.error('Erreur lors de la récupération des statistiques:', error);
      }
    };

    fetchStats();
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
