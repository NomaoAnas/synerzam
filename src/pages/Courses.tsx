import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useCourseStore } from '@/store/courseStore';
import { useAuthStore } from '@/store/authStore';
import { useContentFilters, applyFilters } from '@/hooks/useContentFilters';
import { useContentStats } from '@/hooks/useContentStats';
import { PageHeader } from '@/components/common/PageHeader';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { ContentGrid } from '@/components/cards/ContentGrid';
import { Button } from '@/components/ui/button';

const Courses = () => {
  const { courses, loading, fetchPublicCourses } = useCourseStore();
  const { isAuthenticated } = useAuthStore();
  const { filters, setFilter, reset, activeCount } = useContentFilters();

  useEffect(() => {
    fetchPublicCourses();
  }, [fetchPublicCourses]);

  const ids = useMemo(() => courses.map((course) => course.id), [courses]);
  const stats = useContentStats('courseStatistics', ids);

  const visible = useMemo(
    () => applyFilters({ items: courses, filters, stats }),
    [courses, filters, stats],
  );

  const isEmptyLibrary = courses.length === 0;

  return (
    <div className="page-container py-10 md:py-14">
      <PageHeader
        eyebrow="Bibliothèque"
        title="Cours"
        description="Les cours déposés par la communauté : supports de leçon, synthèses et documents de révision."
        actions={
          isAuthenticated && (
            <Button asChild>
              <Link to="/dashboard?action=publish">
                <Plus className="h-4 w-4" aria-hidden />
                Publier un cours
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
          kind="course"
          items={visible}
          stats={stats}
          loading={loading && isEmptyLibrary}
          skeletonCount={9}
          emptyTitle={isEmptyLibrary ? 'Aucun cours publié pour le moment' : 'Aucun cours ne correspond'}
          emptyDescription={
            isEmptyLibrary
              ? "La bibliothèque attend son premier document. Le vôtre y a toute sa place."
              : 'Élargissez la recherche ou retirez un filtre pour voir plus de résultats.'
          }
          emptyAction={
            isEmptyLibrary ? (
              <Button asChild>
                <Link to="/dashboard?action=publish">Publier un cours</Link>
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

export default Courses;
