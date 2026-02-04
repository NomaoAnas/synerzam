import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { TestCard } from '@/components/cards/TestCard';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useTestStore } from '@/store/testStore';
import { Search, Filter } from 'lucide-react';
import { Discipline } from '@/types';

const SearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const query = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const [searchInput, setSearchInput] = useState(query);
  const [selectedTab, setSelectedTab] = useState('all');
  const [visibilityFilter, setVisibilityFilter] = useState<string>('all');
  const [disciplineFilter, setDisciplineFilter] = useState<Discipline | 'all'>(
    (category as Discipline) || 'all'
  );
  const [fileTypeFilter, setFileTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('recent');

  const { courses, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();
  const { tests, fetchPublicTests } = useTestStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
    fetchPublicTests();
  }, [fetchPublicCourses, fetchPublicExercises, fetchPublicTests]);

  // Filter and search logic
  const filterContent = <T extends { title: string; description: string; teacherName: string; visibility: string; discipline: string; typeFile?: string; publishedAt: string }>(
    items: T[]
  ): T[] => {
    return items
      .filter((item) => {
        // Search filter
        const searchLower = query.toLowerCase();
        const matchesSearch = !query || 
          item.title.toLowerCase().includes(searchLower) ||
          item.description.toLowerCase().includes(searchLower) ||
          item.teacherName.toLowerCase().includes(searchLower);

        // Visibility filter
        const matchesVisibility = visibilityFilter === 'all' || item.visibility === visibilityFilter;

        // Discipline filter
        const matchesDiscipline = disciplineFilter === 'all' || item.discipline === disciplineFilter;

        // File type filter
        const matchesFileType = !item.typeFile || fileTypeFilter === 'all' || item.typeFile === fileTypeFilter;

        return matchesSearch && matchesVisibility && matchesDiscipline && matchesFileType;
      })
      .sort((a, b) => {
        if (sortBy === 'recent') {
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        }
        return 0;
      });
  };

  const filteredCourses = filterContent(courses);
  const filteredExercises = filterContent(exercises);
  const filteredTests = filterContent(tests);

  const totalResults = filteredCourses.length + filteredExercises.length + filteredTests.length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: searchInput, ...(category && { category }) });
  };

  return (
    <PageWrapper>
      <div className="page-container">
        {/* Search Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Résultats de recherche</h1>
          <p className="text-muted-foreground">
            {totalResults} résultat{totalResults > 1 ? 's' : ''} trouvé{totalResults > 1 ? 's' : ''}
            {query && ` pour "${query}"`}
            {category && ` dans ${category}`}
          </p>
        </div>

        {/* Search Bar and Filters */}
        <Card className="mb-8 shadow-soft">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 mb-4">
              <div className="flex-1 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Rechercher des cours, exercices ou tests..."
                    className="pl-10"
                  />
                </div>
                <Button type="submit" className="bg-violet-600 hover:bg-violet-700">
                  <Search className="h-4 w-4" />
                </Button>
              </div>
            </form>

            {/* Filters Row */}
            <div className="flex flex-wrap gap-3">
              <Select value={disciplineFilter} onValueChange={(value) => setDisciplineFilter(value as Discipline | 'all')}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Discipline" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes disciplines</SelectItem>
                  <SelectItem value="mathematique">Mathématique</SelectItem>
                  <SelectItem value="physique">Physique</SelectItem>
                  <SelectItem value="chimie">Chimie</SelectItem>
                  <SelectItem value="biologie">Biologie</SelectItem>
                  <SelectItem value="informatique">Informatique</SelectItem>
                  <SelectItem value="francais">Français</SelectItem>
                  <SelectItem value="anglais">Anglais</SelectItem>
                  <SelectItem value="histoire">Histoire</SelectItem>
                  <SelectItem value="geographie">Géographie</SelectItem>
                  <SelectItem value="philosophie">Philosophie</SelectItem>
                  <SelectItem value="autre">Autre</SelectItem>
                </SelectContent>
              </Select>

              <Select value={visibilityFilter} onValueChange={setVisibilityFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Visibilité" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="public">Publique</SelectItem>
                  <SelectItem value="private">Privée</SelectItem>
                </SelectContent>
              </Select>

              <Select value={fileTypeFilter} onValueChange={setFileTypeFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Type de fichier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous types</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="video">Vidéo</SelectItem>
                  <SelectItem value="document">Document</SelectItem>
                  <SelectItem value="link">Lien</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Plus récents</SelectItem>
                  <SelectItem value="popular">Plus populaires</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Results Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full max-w-2xl">
            <TabsTrigger value="all">
              Tout ({totalResults})
            </TabsTrigger>
            <TabsTrigger value="courses">
              Cours ({filteredCourses.length})
            </TabsTrigger>
            <TabsTrigger value="exercises">
              Exercices ({filteredExercises.length})
            </TabsTrigger>
            <TabsTrigger value="tests">
              Tests ({filteredTests.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-6">
            {filteredCourses.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold mb-4">Cours</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredCourses.map((course) => (
                    <CourseCard key={course.id} course={course} />
                  ))}
                </div>
              </div>
            )}
            {filteredExercises.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold mb-4">Exercices</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredExercises.map((exercise) => (
                    <ExerciseCard key={exercise.id} exercise={exercise} />
                  ))}
                </div>
              </div>
            )}
            {filteredTests.length > 0 && (
              <div>
                <h2 className="text-xl font-semibold mb-4">Tests</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredTests.map((test) => (
                    <TestCard key={test.id} test={test} />
                  ))}
                </div>
              </div>
            )}
            {totalResults === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Aucun résultat trouvé</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="courses">
            {filteredCourses.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Aucun cours trouvé</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="exercises">
            {filteredExercises.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredExercises.map((exercise) => (
                  <ExerciseCard key={exercise.id} exercise={exercise} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Aucun exercice trouvé</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="tests">
            {filteredTests.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredTests.map((test) => (
                  <TestCard key={test.id} test={test} />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Aucun test trouvé</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageWrapper>
  );
};

export default SearchResults;
