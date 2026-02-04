import { useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CourseCard } from '@/components/cards/CourseCard';
import { ExerciseCard } from '@/components/cards/ExerciseCard';
import { TestCard } from '@/components/cards/TestCard';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useTestStore } from '@/store/testStore';
import { useAuthStore } from '@/store/authStore';
import { messageService } from '@/services/messageService';
import { toast } from 'sonner';
import {
  MessageSquare,
  BookOpen,
  FileEdit,
  ClipboardList,
  Building,
  Calendar,
  Mail,
  GraduationCap,
} from 'lucide-react';

const TeacherProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { courses, fetchPublicCourses } = useCourseStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();
  const { tests, fetchPublicTests } = useTestStore();

  useEffect(() => {
    fetchPublicCourses();
    fetchPublicExercises();
    fetchPublicTests();
  }, [fetchPublicCourses, fetchPublicExercises, fetchPublicTests]);

  // Filter content by teacher ID
  const teacherCourses = courses.filter((c) => c.teacherId === id);
  const teacherExercises = exercises.filter((e) => e.teacherId === id);
  const teacherTests = tests.filter((t) => t.teacherId === id);

  // Get teacher info from first available content
  const teacher = teacherCourses[0] || teacherExercises[0] || teacherTests[0];

  const handleSendMessage = async () => {
    if (!user) {
      toast.error('Vous devez être connecté pour envoyer un message');
      navigate('/login');
      return;
    }

    if (!id) {
      toast.error('Impossible de trouver l\'enseignant');
      return;
    }

    if (user.id === id) {
      toast.error('Vous ne pouvez pas vous envoyer de message à vous-même');
      return;
    }

    try {
      // Get or create conversation - this function already checks for existing conversations
      const conversationId = await messageService.getOrCreateConversation(user.id, id);
      // Navigate to messages page with conversation selected
      navigate(`/messages?conversation=${conversationId}`);
    } catch (error) {
      console.error('Error creating conversation:', error);
      toast.error('Erreur lors de la création de la conversation');
    }
  };

  if (!teacher && courses.length > 0) {
    return (
      <PageWrapper>
        <div className="page-container text-center py-20">
        <GraduationCap className="mx-auto h-16 w-16 text-muted-foreground/50 mb-4" />
        <h1 className="text-2xl font-bold mb-2">Enseignant non trouvé</h1>
        <p className="text-muted-foreground mb-6">
          Le profil demandé n'existe pas ou n'est pas accessible.
        </p>
        <Button asChild>
          <Link to="/">Retour à l'accueil</Link>
        </Button>
        </div>
      </PageWrapper>
    );
  }

  const stats = [
    { icon: BookOpen, label: 'Cours', value: teacherCourses.length, color: 'text-primary' },
    { icon: FileEdit, label: 'Exercices', value: teacherExercises.length, color: 'text-secondary' },
    { icon: ClipboardList, label: 'Tests', value: teacherTests.length, color: 'text-success' },
  ];

  return (
    <PageWrapper>
      <div className="page-container">
        {/* Profile Header */}
      <Card className="mb-8 overflow-hidden">
        <div className="h-32 gradient-hero" />
        <CardContent className="relative pt-0 pb-6">
          <div className="flex flex-col md:flex-row md:items-end gap-6 -mt-16">
            <Avatar className="h-32 w-32 border-4 border-card shadow-elevated">
              <AvatarImage src={teacher.teacherAvatar} alt={teacher.teacherName} />
              <AvatarFallback className="text-3xl gradient-primary text-primary-foreground">
                {teacher.teacherName.split(' ').map((n: string) => n[0]).join('')}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold font-display">
                    {teacher.teacherName}
                  </h1>
                  <Badge className="mt-2 gradient-primary text-primary-foreground border-0">
                    Enseignant
                  </Badge>
                </div>
                <Button className="gradient-primary self-start md:self-auto" onClick={handleSendMessage}>
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Envoyer un message
                </Button>
              </div>

              {/* Teacher info not available from content data */}
            </div>
          </div>

          {/* Stats */}
          <div className="mt-8 grid grid-cols-3 gap-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="text-center p-4 rounded-xl bg-muted/50">
                  <Icon className={`mx-auto h-6 w-6 ${stat.color} mb-2`} />
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs defaultValue="courses" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 lg:w-auto lg:inline-grid">
          <TabsTrigger value="courses" className="gap-2">
            <BookOpen className="h-4 w-4" />
            Cours ({teacherCourses.length})
          </TabsTrigger>
          <TabsTrigger value="exercises" className="gap-2">
            <FileEdit className="h-4 w-4" />
            Exercices ({teacherExercises.length})
          </TabsTrigger>
          <TabsTrigger value="tests" className="gap-2">
            <ClipboardList className="h-4 w-4" />
            Tests ({teacherTests.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="courses">
          {teacherCourses.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {teacherCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              Aucun cours publié pour le moment
            </div>
          )}
        </TabsContent>

        <TabsContent value="exercises">
          {teacherExercises.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {teacherExercises.map((exercise) => (
                <ExerciseCard key={exercise.id} exercise={exercise} />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              Aucun exercice publié pour le moment
            </div>
          )}
        </TabsContent>

        <TabsContent value="tests">
          {teacherTests.length > 0 ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {teacherTests.map((test) => (
                <TestCard key={test.id} test={test} />
              ))}
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              Aucun test publié pour le moment
            </div>
          )}
        </TabsContent>
      </Tabs>
      </div>
    </PageWrapper>
  );
};

export default TeacherProfile;
