import { useEffect, useMemo } from 'react';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { LibraryView } from '@/components/library/LibraryView';
import { isExam } from '@/lib/exams';

const Exercises = () => {
  const { exercises: all, loading, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    fetchPublicExercises();
  }, [fetchPublicExercises]);

  // Les sujets d'examen ont leur propre rayon
  const exercises = useMemo(() => all.filter((exercise) => !isExam(exercise)), [all]);

  const stats = useContentStats(
    'exerciseStatistics',
    useMemo(() => exercises.map((exercise) => exercise.id), [exercises]),
  );

  return (
    <LibraryView
      kind="exercise"
      items={exercises}
      loading={loading}
      stats={stats}
      title="Exercices"
      description="Des énoncés à travailler, la plupart accompagnés de leur correction."
      publishLabel="Publier un exercice"
      publishTo="/dashboard?action=publish&type=exercise"
      emptyLibraryTitle="Aucun exercice publié pour le moment"
      emptyLibraryDescription="Déposez un énoncé et sa correction : ce sont les documents les plus recherchés."
    />
  );
};

export default Exercises;
