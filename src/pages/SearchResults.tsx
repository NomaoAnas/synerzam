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
import { Search, Filter, BookOpen, FileEdit, ClipboardList, SlidersHorizontal } from 'lucide-react';
import { Discipline } from '@/types';

type ContentItem = {
  id: string;
  title: string;
  description?: string;
  teacherName: string;
  visibility: string;
  discipline: string;
  typeFile?: string;
  publishedAt: string;
  type: 'course' | 'exercise' | 'test';
  data: any;
};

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

  // Combine all content into one array with type
  const getAllContent = (): ContentItem[] => {
    const allContent: ContentItem[] = [
      ...courses.map(c => ({ ...c, type: 'course' as const, data: c })),
      ...exercises.map(e => ({ ...e, type: 'exercise' as const, data: e })),
      ...tests.map(t => ({ ...t, type: 'test' as const, data: t }))
    ];

    return allContent
      .filter((item) => {
        const searchLower = query.toLowerCase();
        const matchesSearch = !query || 
          item.title.toLowerCase().includes(searchLower) ||
          (item.description && item.description.toLowerCase().includes(searchLower)) ||
          item.teacherName.toLowerCase().includes(searchLower);

        const matchesVisibility = visibilityFilter === 'all' || item.visibility === visibilityFilter;
        const matchesDiscipline = disciplineFilter === 'all' || item.discipline === disciplineFilter;
        const matchesFileType = !item.typeFile || fileTypeFilter === 'all' || item.typeFile === fileTypeFilter;
        const matchesTab = selectedTab === 'all' || item.type === selectedTab;

        return matchesSearch && matchesVisibility && matchesDiscipline && matchesFileType && matchesTab;
      })
      .sort((a, b) => {
        if (sortBy === 'recent') {
          return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        }
        return a.title.localeCompare(b.title);
      });
  };

  const allContent = getAllContent();
  const filteredCourses = allContent.filter(item => item.type === 'course');
  const filteredExercises = allContent.filter(item => item.type === 'exercise');
  const filteredTests = allContent.filter(item => item.type === 'test');

  const totalResults = allContent.length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams({ q: searchInput, ...(category && { category }) });
  };

  return (
    <PageWrapper>
      <div className="page-container py-8 animate-fade-in">
        {/* Search Header */}
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold mb-3 bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent">
            Résultats de recherche
          </h1>
          <p className="text-lg text-muted-foreground">
            <span className="font-semibold text-violet-600">{totalResults}</span> résultat{totalResults > 1 ? 's' : ''} trouvé{totalResults > 1 ? 's' : ''}
            {query && <> pour <span className="font-semibold">"{query}"</span></>}
          </p>
        </div>

        {/* Search Bar and Filters */}
        <Card className="mb-8 shadow-lg border-violet-200">
          <CardContent className="pt-6">
            <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1 flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                  <Input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Rechercher des cours, exercices ou tests..."
                    className="pl-10 h-12 text-base border-violet-200 focus:border-violet-500"
                  />
                </div>
                <Button type="submit" className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 h-12 px-6">
                  <Search className="h-5 w-5" />
                </Button>
              </div>
            </form>

            {/* Filters Row */}
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <SlidersHorizontal className="h-4 w-4" />
                Filtres:
              </div>
              <Select value={disciplineFilter} onValueChange={(value) => setDisciplineFilter(value as Discipline | 'all')}>
                <SelectTrigger className="w-[180px] border-violet-200">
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
                <SelectTrigger className="w-[150px] border-violet-200">
                  <SelectValue placeholder="Visibilité" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes</SelectItem>
                  <SelectItem value="public">Publique</SelectItem>
                  <SelectItem value="private">Privée</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[160px] border-violet-200">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Plus récents</SelectItem>
                  <SelectItem value="title">Par titre</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Results Tabs */}
        <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
          <TabsList className="grid grid-cols-4 w-full max-w-2xl mx-auto bg-violet-100 p-1 h-auto">
            <TabsTrigger value="all" className="data-[state=active]:bg-white data-[state=active]:text-violet-600 py-3">
              <Filter className="h-4 w-4 mr-2" />
              Tout ({allContent.length})
            </TabsTrigger>
            <TabsTrigger value="course" className="data-[state=active]:bg-white data-[state=active]:text-violet-600 py-3">
              <BookOpen className="h-4 w-4 mr-2" />
              Cours ({filteredCourses.length})
            </TabsTrigger>
            <TabsTrigger value="exercise" className="data-[state=active]:bg-white data-[state=active]:text-violet-600 py-3">
              <FileEdit className="h-4 w-4 mr-2" />
              Exercices ({filteredExercises.length})
            </TabsTrigger>
            <TabsTrigger value="test" className="data-[state=active]:bg-white data-[state=active]:text-violet-600 py-3">
              <ClipboardList className="h-4 w-4 mr-2" />
              Tests ({filteredTests.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab Content - All */}
          <TabsContent value="all" className="space-y-4">
            {allContent.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {allContent.map((item) => {
                  if (item.type === 'course') return <CourseCard key={item.id} course={item.data} />;
                  if (item.type === 'exercise') return <ExerciseCard key={item.id} exercise={item.data} />;
                  if (item.type === 'test') return <TestCard key={item.id} test={item.data} />;
                  return null;
                })}
              </div>
            ) : (
              <div className="text-center py-16 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl">
                <Search className="mx-auto h-16 w-16 text-violet-300 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Aucun résultat trouvé</h3>
                <p className="text-muted-foreground">
                  Essayez de modifier vos filtres ou votre recherche
                </p>
              </div>
            )}
          </TabsContent>

          {/* Tab Content - Courses */}
          <TabsContent value="course">
            {filteredCourses.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((item) => (
                  <CourseCard key={item.id} course={item.data} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl">
                <BookOpen className="mx-auto h-16 w-16 text-violet-300 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Aucun cours trouvé</h3>
                <p className="text-muted-foreground">Essayez de modifier vos filtres</p>
              </div>
            )}
          </TabsContent>

          {/* Tab Content - Exercises */}
          <TabsContent value="exercise">
            {filteredExercises.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredExercises.map((item) => (
                  <ExerciseCard key={item.id} exercise={item.data} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl">
                <FileEdit className="mx-auto h-16 w-16 text-violet-300 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Aucun exercice trouvé</h3>
                <p className="text-muted-foreground">Essayez de modifier vos filtres</p>
              </div>
            )}
          </TabsContent>

          {/* Tab Content - Tests */}
          <TabsContent value="test">
            {filteredTests.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredTests.map((item) => (
                  <TestCard key={item.id} test={item.data} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-gradient-to-br from-violet-50 to-purple-50 rounded-2xl">
                <ClipboardList className="mx-auto h-16 w-16 text-violet-300 mb-4" />
                <h3 className="text-xl font-semibold mb-2">Aucun test trouvé</h3>
                <p className="text-muted-foreground">Essayez de modifier vos filtres</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </PageWrapper>
  );
};

export default SearchResults;
