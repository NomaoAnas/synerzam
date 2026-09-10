import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, getCountFromServer } from 'firebase/firestore';
import { ArrowRight } from 'lucide-react';
import { db } from '@/services/firebase';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { HeroSection, type HeroStats } from '@/components/home/HeroSection';
import { SectionHeading } from '@/components/common/SectionHeading';
import { ContentGrid } from '@/components/cards/ContentGrid';
import { DisciplineShelf } from '@/components/home/DisciplineShelf';
import { Button } from '@/components/ui/button';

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
        // Le bandeau de chiffres est facultatif : on le masque plutôt que d'échouer.
        console.error('Chargement des compteurs impossible', error);
      }
    };

    loadCounts();
  }, []);

  const recentCourses = courses.slice(0, 6);
  const recentExercises = exercises.slice(0, 3);

  return (
    <>
      <HeroSection stats={stats} courses={courses} />

      <div className="page-container py-16 md:py-20">
        <section aria-labelledby="derniers-cours">
          <SectionHeading
            title="Derniers cours déposés"
            description="Les documents les plus récemment partagés par la communauté."
            linkTo="/courses"
            linkLabel="Tous les cours"
          />
          <ContentGrid
            kind="course"
            items={recentCourses}
            loading={coursesLoading && courses.length === 0}
            skeletonCount={6}
            emptyTitle="La bibliothèque est encore vide"
            emptyDescription="Soyez la première personne à déposer un cours : il sera visible ici."
            emptyAction={
              <Button asChild>
                <Link to="/dashboard?action=publish">Publier un cours</Link>
              </Button>
            }
          />
        </section>

        <section className="mt-20" aria-labelledby="disciplines">
          <SectionHeading title="Par discipline" description="Trouvez directement la matière qui vous intéresse." />
          <DisciplineShelf />
        </section>

        {(exercisesLoading || recentExercises.length > 0) && (
          <section className="mt-20" aria-labelledby="derniers-exercices">
            <SectionHeading
              title="Exercices corrigés"
              description="Des énoncés accompagnés de leur correction, pour s'entraîner seul."
              linkTo="/exercises"
              linkLabel="Tous les exercices"
            />
            <ContentGrid
              kind="exercise"
              items={recentExercises}
              loading={exercisesLoading && exercises.length === 0}
              skeletonCount={3}
            />
          </section>
        )}

        {/* Invitation à contribuer, en aplat d'encre */}
        <section className="mt-20 overflow-hidden rounded-lg bg-ink px-6 py-12 text-ink-foreground md:px-12 md:py-16">
          <div className="max-w-2xl">
            <span className="font-sans text-xs font-semibold uppercase tracking-[0.14em] text-ink-foreground/50">
              Contribuer
            </span>
            <h2 className="mt-3 text-ink-foreground">Un document utile dort sur votre ordinateur ?</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-foreground/75">
              Déposez-le en quelques minutes. Vous choisissez s'il est public ou réservé aux personnes à qui
              vous donnez le code d'accès, et s'il peut être téléchargé.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/dashboard?action=publish">
                  Publier un document
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-ink-foreground/25 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"
              >
                <Link to="/courses">Explorer d'abord</Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Index;
