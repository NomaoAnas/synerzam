import { useEffect, useMemo } from 'react';
import { useCourseStore } from '@/store/courseStore';
import { useContentStats } from '@/hooks/useContentStats';
import { LibraryView } from '@/components/library/LibraryView';

/** Ouvrages : livres, manuels, dictionnaires, œuvres, mémoires, modèles… */
const Books = () => {
  const { books, loading, fetchPublicCourses } = useCourseStore();

  useEffect(() => {
    fetchPublicCourses();
  }, [fetchPublicCourses]);

  const stats = useContentStats(
    'courseStatistics',
    useMemo(() => books.map((book) => book.id), [books]),
  );

  return (
    <LibraryView
      kind="course"
      items={books}
      loading={loading}
      stats={stats}
      basePath="/ouvrages"
      withBookFilters
      title="Ouvrages"
      description="Livres et manuels, dictionnaires, romans et œuvres, mémoires, lettres types et modèles."
      publishLabel="Partager un ouvrage"
      publishTo="/studio?action=publish&type=book"
      emptyLibraryTitle="Aucun ouvrage pour le moment"
      emptyLibraryDescription="Un manuel libre de droits, un mémoire, une lettre type : partagez ce qui peut servir aux autres."
    />
  );
};

export default Books;
