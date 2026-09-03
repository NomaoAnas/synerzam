import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useExerciseStore } from '@/store/exerciseStore';
import { useAuthStore } from '@/store/authStore';
import { useContentFilters, applyFilters } from '@/hooks/useContentFilters';
import { useContentStats } from '@/hooks/useContentStats';
import { PageHeader } from '@/components/common/PageHeader';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { ContentGrid } from '@/components/cards/ContentGrid';
import { Button } from '@/components/ui/button';

const Exercises = () => {
  const { exercises, loading, fetchPublicExercises } = useExerciseStore();
  const { isAuthenticated } = useAuthStore();
  const { filters, setFilter, reset, activeCount } = useContentFilters();

  useEffect(() => {
    fetchPublicExercises();
  }, [fetchPublicExercises]);

  const ids = useMemo(() => exercises.map((exercise) => exercise.id), [exercises]);
  const stats = useContentStats('exerciseStatistics', ids);

  const visible = useMemo(
    () => applyFilters({ items: exercises, filters, stats }),
    [exercises, filters, stats],
  );

  const isEmptyLibrary = exercises.length === 0;

  return (
    <div className="page-container py-10 md:py-14">
      <PageHeader
        eyebrow="Bibliothèque"
        title="Exercices"
        description="Des énoncés à travailler, la plupart accompagnés de leur correction."
        actions={
          isAuthenticated && (
            <Button asChild>
              <Link to="/dashboard?action=publish">
                <Plus className="h-4 w-4" aria-hidden />
                Publier un exercice
              </Link>
            </Button>
          )
        }
      />

      <div className="mt-8">
        <ContentFilters
          filters={filters}
          onChange={setFilter}
          onReset={reset}
          activeCount={activeCount}
          resultCount={visible.length}
        />
      </div>

      <div className="mt-8">
        <ContentGrid
          kind="exercise"
          items={visible}
          stats={stats}
          loading={loading && isEmptyLibrary}
          skeletonCount={9}
          emptyTitle={isEmptyLibrary ? 'Aucun exercice publié pour le moment' : 'Aucun exercice ne correspond'}
          emptyDescription={
            isEmptyLibrary
              ? 'Déposez un énoncé et sa correction : ce sont les documents les plus recherchés.'
              : 'Élargissez la recherche ou retirez un filtre pour voir plus de résultats.'
          }
          emptyAction={
            isEmptyLibrary ? (
              <Button asChild>
                <Link to="/dashboard?action=publish">Publier un exercice</Link>
              </Button>
            ) : (
              <Button variant="outline" onClick={reset}>
                Effacer les filtres
              </Button>
            )
          }
        />
      </div>
    </div>
  );
};

export default Exercises;
