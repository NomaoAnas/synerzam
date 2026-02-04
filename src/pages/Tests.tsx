import { useState, useEffect } from 'react';
import { TestCard } from '@/components/cards/TestCard';
import { ContentFilters } from '@/components/filters/ContentFilters';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { ClipboardList, Loader2 } from 'lucide-react';
import { useTestStore } from '@/store/testStore';

const Tests = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const { tests, loading, fetchPublicTests } = useTestStore();

  useEffect(() => {
    fetchPublicTests();
  }, [fetchPublicTests]);

  const filteredTests = tests.filter((test) => {
    const matchesSearch =
      searchQuery === '' ||
      test.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      test.teacherName.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesVisibility =
      visibilityFilter === 'all' || test.visibility === visibilityFilter;

    const matchesCategory =
      categoryFilter === 'all' || test.discipline === categoryFilter;

    return matchesSearch && matchesVisibility && matchesCategory;
  });

  return (
    <PageWrapper withWhiteContainer>
      <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-secondary">
            <ClipboardList className="h-5 w-5 text-secondary-foreground" />
          </div>
          <h1 className="section-title">Tests en ligne</h1>
        </div>
        <p className="text-muted-foreground">
          Évaluez vos connaissances avec nos QCM interactifs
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
      ) : filteredTests.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredTests.map((test) => (
            <TestCard key={test.id} test={test} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground/50 mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">
            {tests.length === 0 ? 'Aucun test disponible' : 'Aucun test trouvé'}
          </h3>
          <p className="text-muted-foreground">
            {tests.length === 0 
              ? 'Aucun test n\'a encore été publié' 
              : 'Essayez de modifier vos critères de recherche'}
          </p>
        </div>
      )}
      </div>
    </PageWrapper>
  );
};

export default Tests;
