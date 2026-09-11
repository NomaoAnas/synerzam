import { useEffect, useMemo } from 'react';
import { useExerciseStore } from '@/store/exerciseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { LibraryView } from '@/components/library/LibraryView';
import { isExam } from '@/lib/exams';

/** Sujets d'examen : Bac, brevet, concours, examens et devoirs, souvent avec leur corrigé. */
const Exams = () => {
  const { exercises, loading, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    fetchPublicExercises();
  }, [fetchPublicExercises]);

  const exams = useMemo(() => exercises.filter(isExam), [exercises]);

  const stats = useContentStats(
    'exerciseStatistics',
    useMemo(() => exams.map((exam) => exam.id), [exams]),
  );

  return (
    <LibraryView
      kind="exercise"
      items={exams}
      loading={loading}
      stats={stats}
      basePath="/exams"
      withExamFilters
      title="Sujets"
      description="Devoirs, interrogations, examens, concours et bac des années passées, souvent avec leur corrigé."
      publishLabel="Publier un sujet"
      publishTo="/studio?action=publish&type=exam"
      emptyLibraryTitle="Aucun sujet pour le moment"
      emptyLibraryDescription="Un sujet de Bac ou de concours avec son corrigé est l'un des documents les plus utiles avant une épreuve."
    />
  );
};

export default Exams;
