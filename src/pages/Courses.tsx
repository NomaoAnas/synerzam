import { useState, useEffect } from 'react';
import { CourseCard } from '@/components/cards/CourseCard';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { BookOpen, Loader2 } from 'lucide-react';
import { useCourseStore } from '@/store/courseStore';
import { Course } from '@/types';

const Courses = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const { courses, loading, fetchPublicCourses } = useCourseStore();

  useEffect(() => {
    fetchPublicCourses();
  }, [fetchPublicCourses]);

  const filteredCourses = courses.filter((course) => {
    const matchesSearch =
      searchQuery === '' ||
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.teacherName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesVisibility =
      visibilityFilter === 'all' || course.visibility === visibilityFilter;

    const matchesCategory =
      categoryFilter === 'all' || course.discipline === categoryFilter;

    return matchesSearch && matchesVisibility && matchesCategory;
  });

  return (
    <PageWrapper withWhiteContainer>
      <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary">
            <BookOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <h1 className="section-title">Cours</h1>
        </div>
        <p className="text-muted-foreground">
          Explorez notre bibliothèque de cours créés par des enseignants qualifiés
        </p>
      </div>

      {/* Filters */}
      <div className="mb-8">
        <ContentFilters
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          visibilityFilter={visibilityFilter}
          onVisibilityChange={setVisibilityFilter}
          categoryFilter={categoryFilter}
          onCategoryChange={setCategoryFilter}
        />
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredCourses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <BookOpen className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">
            {courses.length === 0 ? 'Aucun cours disponible' : 'Aucun cours trouvé'}
          </h3>
          <p className="text-muted-foreground">
            {courses.length === 0 
              ? 'Aucun cours n\'a encore été publié' 
              : 'Essayez de modifier vos critères de recherche'}
          </p>
        </div>
      )}
      </div>
    </PageWrapper>
  );
};

export default Courses;
