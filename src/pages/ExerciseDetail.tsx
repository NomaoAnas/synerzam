import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { useExerciseStore } from '@/store/exerciseStore';
import { useAuthStore } from '@/store/authStore';
import { trackView } from '@/services/viewService';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Video,
  Link as LinkIcon,
  File,
  Lock,
  Globe,
  Calendar,
  CheckCircle,
  Flag,
} from 'lucide-react';
import { toast } from 'sonner';

const contentTypeIcons = {
  pdf: FileText,
  document: File,
  video: Video,
  link: LinkIcon,
};

const contentTypeLabels = {
  pdf: 'Document PDF',
  document: 'Document',
  video: 'Vidéo',
  link: 'Lien externe',
};

const ExerciseDetail = () => {
  const { id } = useParams();
  const { user } = useAuthStore();
  const { exercises, fetchPublicExercises } = useExerciseStore();
  const exercise = exercises.find((e) => e.id === id);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);

  useEffect(() => {
    if (exercises.length === 0) {
      fetchPublicExercises();
    }
  }, [exercises.length, fetchPublicExercises]);

  // Track view once per session
  useEffect(() => {
    if (exercise && !hasViewed && id) {
      trackView('exercise', id, exercise.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      setHasViewed(true);
    }
  }, [exercise, hasViewed, id, user]);

  if (!exercise) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="text-center py-20">
          <FileText className="mx-auto h-16 w-16 text-muted-foreground/50 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Exercice non trouvé</h1>
          <p className="text-muted-foreground mb-6">
            L'exercice demandé n'existe pas ou n'est pas accessible.
          </p>
          <Button asChild>
            <Link to="/exercises">Retour aux exercices</Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const ContentIcon = contentTypeIcons[exercise.typeFile] || FileText;
  const isPrivate = exercise.visibility === 'private';
  const canAccess = !isPrivate || hasAccess;

  const handleCodeSubmit = (code: string) => {
    if (code === exercise.invitationCode) {
      setHasAccess(true);
      setShowCodeModal(false);
      toast.success('Accès autorisé !');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleAccessContent = (type: 'exercise' | 'correction') => {
    if (!canAccess) {
      setShowCodeModal(true);
      return;
    }
    toast.success(`Ouverture ${type === 'exercise' ? 'de l\'exercice' : 'de la correction'}...`);
  };

  return (
    <PageWrapper withWhiteContainer>
      <div>
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/exercises" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Retour aux exercices
          </Link>
      </Button>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge variant="outline" className="text-sm">
                  {exercise.discipline}
                </Badge>
                <Badge variant="secondary" className="gap-1">
                  <ContentIcon className="h-3 w-3" />
                  {contentTypeLabels[exercise.typeFile] || exercise.typeFile}
                </Badge>
                {exercise.visibility === 'public' ? (
                  <Badge className="badge-public">
                    <Globe className="mr-1 h-3 w-3" />
                    Public
                  </Badge>
                ) : (
                  <Badge className="badge-private">
                    <Lock className="mr-1 h-3 w-3" />
                    Privé
                  </Badge>
                )}
              </div>

              <h1 className="text-2xl md:text-3xl font-bold font-display mb-4">
                {exercise.title}
              </h1>

              <p className="text-muted-foreground leading-relaxed mb-6">
                {exercise.description}
              </p>

              <div className="flex items-center gap-2 text-success mb-6">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Correction disponible</span>
              </div>

              {canAccess ? (
                <Tabs defaultValue="exercise" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="exercise" className="gap-2">
                      <ContentIcon className="h-4 w-4" />
                      Exercice
                    </TabsTrigger>
                    <TabsTrigger value="correction" className="gap-2">
                      <CheckCircle className="h-4 w-4" />
                      Correction
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="exercise" className="mt-6">
                    <div className="p-6 rounded-lg bg-muted/50 text-center">
                      <ContentIcon className="mx-auto h-12 w-12 text-primary mb-4" />
                      <h3 className="font-semibold mb-2">Énoncé de l'exercice</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {contentTypeLabels[exercise.typeFile] || exercise.typeFile}
                      </p>
                      <div className="flex flex-wrap justify-center gap-3">
                        {exercise.typeFile === 'link' ? (
                          <Button onClick={() => handleAccessContent('exercise')} className="gradient-primary">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Ouvrir le lien
                          </Button>
                        ) : (
                          <>
                            <Button onClick={() => handleAccessContent('exercise')} className="gradient-primary">
                              <ExternalLink className="h-4 w-4 mr-2" />
                              Consulter
                            </Button>
                            <Button variant="outline" onClick={() => handleAccessContent('exercise')}>
                              <Download className="h-4 w-4 mr-2" />
                              Télécharger
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="correction" className="mt-6">
                    {exercise.hasCorrection ? (
                      <div className="p-6 rounded-lg bg-success/5 border border-success/20 text-center">
                        <CheckCircle className="mx-auto h-12 w-12 text-success mb-4" />
                        <h3 className="font-semibold mb-2">Correction disponible</h3>
                        <p className="text-sm text-muted-foreground mb-4">
                          Consultez la correction de cet exercice
                        </p>
                        <div className="flex flex-wrap justify-center gap-3">
                          <Button onClick={() => handleAccessContent('correction')} className="bg-success text-success-foreground hover:bg-success/90">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Consulter la correction
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-6 rounded-lg bg-muted/30 border border-muted text-center">
                        <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
                        <h3 className="font-semibold mb-2">Pas de correction</h3>
                        <p className="text-sm text-muted-foreground">
                          Aucune correction n'est disponible pour cet exercice
                        </p>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              ) : (
                <Button size="lg" onClick={() => setShowCodeModal(true)} className="gradient-secondary">
                  <Lock className="h-4 w-4 mr-2" />
                  Entrer le code d'accès
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Teacher Card */}
          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Créé par</h3>
              <Link to={`/profile/${exercise.teacherId}`} className="flex items-center gap-3 group">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={exercise.teacherAvatar} alt={exercise.teacherName} />
                  <AvatarFallback className="gradient-primary text-primary-foreground">
                    {exercise.teacherName.split(' ').map((n) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium group-hover:text-primary transition-colors">
                    {exercise.teacherName}
                  </p>
                  <p className="text-sm text-muted-foreground">Enseignant</p>
                </div>
              </Link>

              <Button variant="outline" className="w-full mt-4" asChild>
                <Link to={`/profile/${exercise.teacherId}`}>
                  Voir le profil
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Details Card */}
          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">Informations</h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>
                    Publié le{' '}
                    {new Date(exercise.createdAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ContentIcon className="h-4 w-4" />
                  <span>Exercice : {contentTypeLabels[exercise.typeFile] || exercise.typeFile}</span>
                </div>
                {exercise.hasCorrection && (
                  <div className="flex items-center gap-2 text-success">
                    <CheckCircle className="h-4 w-4" />
                    <span>
                      {exercise.correctionIncluded 
                        ? 'Correction incluse dans le fichier' 
                        : 'Correction séparée disponible'}
                    </span>
                  </div>
                )}
                {isPrivate && (
                  <div className="flex items-center gap-2 text-warning">
                    <Lock className="h-4 w-4" />
                    <span>Code d'accès requis</span>
                  </div>
                )}
              </div>
              
              {/* Bouton de signalement */}
              <div className="mt-6 pt-6 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowReportModal(true)}
                  className="w-full text-muted-foreground hover:text-orange-600"
                >
                  <Flag className="h-4 w-4 mr-2" />
                  Signaler cet exercice
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <InvitationCodeModal
        isOpen={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        onSubmit={handleCodeSubmit}
        contentTitle={exercise.title}
      />
      
      <ReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        contentType="exercise"
        contentId={exercise.id}
        contentTitle={exercise.title}
      />
      </div>
    </PageWrapper>
  );
};

export default ExerciseDetail;
