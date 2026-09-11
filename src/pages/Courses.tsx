import { useEffect, useMemo } from 'react';
import { useCourseStore } from '@/store/courseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { LibraryView } from '@/components/library/LibraryView';

const Courses = () => {
  const { courses, loading, fetchPublicCourses } = useCourseStore();

  useEffect(() => {
    fetchPublicCourses();
  }, [fetchPublicCourses]);

  const stats = useContentStats(
    'courseStatistics',
    useMemo(() => courses.map((course) => course.id), [courses]),
  );

  return (
    <LibraryView
      kind="course"
      items={courses}
      loading={loading}
      stats={stats}
      title="Cours"
      description="Supports de leçon, synthèses et fiches de révision déposés par la communauté."
      publishLabel="Publier un cours"
      publishTo="/dashboard?action=publish&type=course"
      emptyLibraryTitle="Aucun cours publié pour le moment"
      emptyLibraryDescription="La bibliothèque attend son premier document. Le vôtre y a toute sa place."
    />
  );
};

export default Courses;
