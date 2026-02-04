import { useState, useEffect } from 'react';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { FileEdit, Loader2 } from 'lucide-react';
import { useExerciseStore } from '@/store/exerciseStore';

const Exercises = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const { exercises, loading, fetchPublicExercises } = useExerciseStore();

  useEffect(() => {
    fetchPublicExercises();
  }, [fetchPublicExercises]);

  const filteredExercises = exercises.filter((exercise) => {
    const matchesSearch =
      searchQuery === '' ||
      exercise.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exercise.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exercise.teacherName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesVisibility =
      visibilityFilter === 'all' || exercise.visibility === visibilityFilter;

    const matchesCategory =
      categoryFilter === 'all' || exercise.discipline === categoryFilter;

    return matchesSearch && matchesVisibility && matchesCategory;
  });

  return (
    <PageWrapper withWhiteContainer>
      <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-primary">
            <FileEdit className="h-5 w-5 text-primary-foreground" />
          </div>
          <h1 className="section-title">Exercices</h1>
        </div>
        <p className="text-muted-foreground">
          Pratiquez avec des exercices accompagnés de corrections détaillées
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
      ) : filteredExercises.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredExercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <FileEdit className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">
            {exercises.length === 0 ? 'Aucun exercice disponible' : 'Aucun exercice trouvé'}
          </h3>
          <p className="text-muted-foreground">
            {exercises.length === 0 
              ? 'Aucun exercice n\'a encore été publié' 
              : 'Essayez de modifier vos critères de recherche'}
          </p>
        </div>
      )}
      </div>
    </PageWrapper>
  );
};

export default Exercises;
