import { useEffect, useMemo } from 'react';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { LibraryView } from '@/components/library/LibraryView';

const Exercises = () => {
  const { exercises, loading, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    fetchPublicExercises();
  }, [fetchPublicExercises]);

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
      emptyLibraryTitle="Aucun exercice publié pour le moment"
      emptyLibraryDescription="Déposez un énoncé et sa correction : ce sont les documents les plus recherchés."
    />
  );
};

export default Exercises;
