import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { CommentSection } from '@/components/CommentSection';
import { SubscribeButton } from '@/components/SubscribeButton';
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
  Eye,
  User,
  BookOpen,
  Clock,
  ChevronRight,
  Share2,
  Award,
  Target,
  Lightbulb,
  BarChart3,
} from 'lucide-react';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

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
  const { exercises, fetchPublicExercises, incrementViewCount, currentCorrection, fetchCorrectionByExerciseId } = useExerciseStore();
  const exercise = exercises.find((e) => e.id === id);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    if (exercises.length === 0) {
      fetchPublicExercises();
    }
  }, [exercises.length, fetchPublicExercises]);

  useEffect(() => {
    if (exercise && !hasViewed && id) {
      trackView('exercise', id, exercise.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      incrementViewCount(id);
      setHasViewed(true);
    }
  }, [exercise, hasViewed, id, user, incrementViewCount]);

  // Récupérer la correction si elle existe
  useEffect(() => {
    if (exercise?.hasCorrection && id && !exercise.correctionIncluded) {
      fetchCorrectionByExerciseId(id);
    }
  }, [exercise?.hasCorrection, exercise?.correctionIncluded, id, fetchCorrectionByExerciseId]);

  const handleCodeSubmit = (code: string) => {
    if (exercise && code === exercise.invitationCode) {
      setHasAccess(true);
      setShowCodeModal(false);
      toast.success('Accès autorisé !');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleAccessContent = (type: 'exercise' | 'correction') => {
    if (!exercise) return;
    
    if (!canAccess) {
      setShowCodeModal(true);
      return;
    }
    
    if (type === 'exercise') {
      if (exercise.mediaItems && exercise.mediaItems.length > 0) {
        window.open(exercise.mediaItems[0].url, '_blank', 'noopener,noreferrer');
      } else if (exercise.externalLinks && exercise.externalLinks.length > 0) {
        window.open(exercise.externalLinks[0], '_blank', 'noopener,noreferrer');
      } else if (exercise.mediaUrls && exercise.mediaUrls.length > 0) {
        window.open(exercise.mediaUrls[0], '_blank', 'noopener,noreferrer');
      }
      toast.success('Ouverture de l\'exercice...');
    } else if (type === 'correction' && currentCorrection) {
      if (currentCorrection.mediaItems && currentCorrection.mediaItems.length > 0) {
        window.open(currentCorrection.mediaItems[0].url, '_blank', 'noopener,noreferrer');
      } else if (currentCorrection.externalLinks && currentCorrection.externalLinks.length > 0) {
        window.open(currentCorrection.externalLinks[0], '_blank', 'noopener,noreferrer');
      } else if (currentCorrection.mediaUrls && currentCorrection.mediaUrls.length > 0) {
        window.open(currentCorrection.mediaUrls[0], '_blank', 'noopener,noreferrer');
      }
      toast.success('Ouverture de la correction...');
    }
  };

  const handleDownload = (type: 'exercise' | 'correction' = 'exercise') => {
    if (!exercise) return;
    
    if (type === 'exercise') {
      const firstMedia = exercise.mediaItems?.[0];
      if (firstMedia?.url) {
        const link = document.createElement('a');
        link.href = firstMedia.url;
        link.download = firstMedia.name || 'exercice';
        link.click();
        toast.success('Téléchargement de l\'exercice...');
      }
    } else if (type === 'correction' && currentCorrection) {
      const firstMedia = currentCorrection.mediaItems?.[0];
      if (firstMedia?.url) {
        const link = document.createElement('a');
        link.href = firstMedia.url;
        link.download = firstMedia.name || 'correction';
        link.click();
        toast.success('Téléchargement de la correction...');
      }
    }
  };

  const handleShare = async () => {
    if (!exercise) return;
    
    setIsSharing(true);
    const shareData = {
      title: `Exercice: ${exercise.title}`,
      text: exercise.description?.substring(0, 100) + '...',
      url: window.location.href,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Lien copié dans le presse-papier !');
      }
    } catch (error) {
      console.error('Error sharing:', error);
    } finally {
      setIsSharing(false);
    }
  };

  if (!exercise) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Exercice non trouvé</h1>
          <p className="text-muted-foreground mb-6 max-w-md">
            L'exercice demandé n'existe pas ou n'est pas accessible.
          </p>
          <Button asChild className="px-6">
            <Link to="/exercises" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Retour aux exercices
            </Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const ContentIcon = contentTypeIcons[exercise.typeFile] || FileText;
  const isPrivate = exercise.visibility === 'private';
  const canAccess = !isPrivate || hasAccess;

  return (
    <PageWrapper withWhiteContainer>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 lg:mb-8">
          <ol className="flex items-center text-sm text-muted-foreground">
            <li>
              <Link to="/exercises" className="hover:text-primary transition-colors">
                Exercices
              </Link>
            </li>
            <ChevronRight className="h-4 w-4 mx-2" />
            <li className="font-medium text-primary truncate max-w-xs md:max-w-md">
              {exercise.title}
            </li>
          </ol>
        </nav>

        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6 lg:space-y-8">
            {/* Hero Section */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6 lg:p-8 border border-primary/10">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-16 translate-x-16"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-full translate-y-12 -translate-x-12"></div>
              
              <div className="relative">
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                    {exercise.discipline}
                  </Badge>
                  <Badge variant="outline" className="flex items-center gap-1.5">
                    <ContentIcon className="h-3.5 w-3.5" />
                    {contentTypeLabels[exercise.typeFile] || exercise.typeFile}
                  </Badge>
                  {isPrivate ? (
                    <Badge variant="outline" className="border-orange-200 text-orange-700 bg-orange-50">
                      <Lock className="h-3.5 w-3.5 mr-1" />
                      Privé
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="border-green-200 text-green-700 bg-green-50">
                      <Globe className="h-3.5 w-3.5 mr-1" />
                      Public
                    </Badge>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight mb-4">
                  {exercise.title}
                </h1>

                <p className="text-lg text-muted-foreground leading-relaxed mb-6">
                  {exercise.description}
                </p>

                {/* Stats */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-6">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Publié le {new Date(exercise.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4" />
                    <span>Exercice</span>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap gap-3">
                  {canAccess ? (
                    <>
                      <Button 
                        size="lg" 
                        onClick={() => handleAccessContent('exercise')}
                        className="bg-primary hover:bg-primary/90 shadow-lg"
                      >
                        <FileText className="h-5 w-5 mr-2" />
                        Voir l'exercice
                      </Button>
                      
                      {exercise.isDownloadable && (
                        <Button 
                          size="lg" 
                          variant="outline" 
                          onClick={() => handleDownload('exercise')}
                          className="border-primary/20 hover:border-primary hover:bg-primary/5"
                        >
                          <Download className="h-5 w-5 mr-2" />
                          Télécharger
                        </Button>
                      )}

                      <Button 
                        size="lg" 
                        variant="ghost" 
                        onClick={handleShare}
                        disabled={isSharing}
                      >
                        <Share2 className="h-5 w-5 mr-2" />
                        Partager
                      </Button>
                    </>
                  ) : (
                    <Button 
                      size="lg" 
                      onClick={() => setShowCodeModal(true)}
                      className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
                    >
                      <Lock className="h-5 w-5 mr-2" />
                      Entrer le code d'accès
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Content Tabs */}
            <Card className="border shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                <Tabs defaultValue="exercise" className="w-full">
                  <TabsList className="w-full grid grid-cols-2 h-14 rounded-none border-b bg-muted/30">
                    <TabsTrigger 
                      value="exercise" 
                      className="data-[state=active]:bg-background data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary h-full"
                    >
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5" />
                        <div className="text-left">
                          <div className="font-semibold">Exercice</div>
                          <div className="text-xs text-muted-foreground">Consulter l'énoncé</div>
                        </div>
                      </div>
                    </TabsTrigger>
                    {exercise.hasCorrection && (
                      <TabsTrigger 
                        value="correction" 
                        className="data-[state=active]:bg-background data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary h-full"
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-5 w-5" />
                          <div className="text-left">
                            <div className="font-semibold">Correction</div>
                            <div className="text-xs text-muted-foreground">Disponible</div>
                          </div>
                        </div>
                      </TabsTrigger>
                    )}
                  </TabsList>
                  
                  <TabsContent value="exercise" className="p-6">
                    <div className="mb-6">
                      <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
                        <Target className="h-5 w-5 text-primary" />
                        Énoncé de l'exercice
                      </h2>
                      <p className="text-muted-foreground">Consultez et téléchargez l'exercice complet</p>
                    </div>
                    
                    {canAccess ? (
                      <div className="space-y-6">
                        <MediaDisplay
                          mediaItems={exercise.mediaItems}
                          externalLinks={exercise.externalLinks}
                          youtubeLinks={exercise.youtubeLinks}
                          mediaUrls={exercise.mediaUrls}
                          isDownloadable={exercise.isDownloadable}
                          canAccess={canAccess}
                        />
                        
                        {exercise.isDownloadable && (
                          <div className="flex justify-end">
                            <Button 
                              variant="outline" 
                              onClick={() => handleDownload('exercise')}
                              className="gap-2"
                            >
                              <Download className="h-4 w-4" />
                              Télécharger l'exercice
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-8 text-center">
                        <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <h3 className="font-semibold mb-2">Accès restreint</h3>
                        <p className="text-muted-foreground mb-4">
                          Entrez le code d'accès pour consulter cet exercice
                        </p>
                        <Button onClick={() => setShowCodeModal(true)}>
                          <Lock className="h-4 w-4 mr-2" />
                          Entrer le code
                        </Button>
                      </div>
                    )}
                  </TabsContent>
                  
                  {exercise.hasCorrection && (
                    <TabsContent value="correction" className="p-6">
                      <div className="mb-6">
                        <h2 className="text-xl font-semibold mb-2 flex items-center gap-2">
                          <CheckCircle className="h-5 w-5 text-green-600" />
                          Correction de l'exercice
                        </h2>
                        <p className="text-muted-foreground">
                          {exercise.correctionIncluded 
                            ? 'La correction est incluse dans le fichier de l\'exercice' 
                            : 'Consultez la solution complète'}
                        </p>
                      </div>
                      
                      {canAccess ? (
                        <div className="space-y-6">
                          {exercise.correctionIncluded ? (
                            <div className="p-6 rounded-lg bg-green-50 border border-green-200">
                              <div className="flex items-start gap-4">
                                <div className="flex-shrink-0">
                                  <CheckCircle className="h-10 w-10 text-green-600" />
                                </div>
                                <div>
                                  <h3 className="font-semibold text-green-800 mb-2">Correction incluse</h3>
                                  <p className="text-green-700 mb-4">
                                    La correction se trouve dans le fichier de l'exercice ci-dessus.
                                  </p>
                                </div>
                              </div>
                            </div>
                          ) : currentCorrection ? (
                            <>
                              <MediaDisplay
                                mediaItems={currentCorrection.mediaItems}
                                externalLinks={currentCorrection.externalLinks}
                                youtubeLinks={currentCorrection.youtubeLinks}
                                mediaUrls={currentCorrection.mediaUrls}
                                isDownloadable={currentCorrection.isDownloadable}
                                canAccess={canAccess}
                              />
                              
                              {currentCorrection.isDownloadable && (
                                <div className="flex justify-end">
                                  <Button 
                                    variant="outline" 
                                    onClick={() => {
                                      const firstMedia = currentCorrection.mediaItems?.[0];
                                      if (firstMedia?.url) {
                                        const link = document.createElement('a');
                                        link.href = firstMedia.url;
                                        link.download = firstMedia.name || 'correction';
                                        link.click();
                                        toast.success('Téléchargement de la correction...');
                                      }
                                    }}
                                    className="gap-2"
                                  >
                                    <Download className="h-4 w-4" />
                                    Télécharger la correction
                                  </Button>
                                </div>
                              )}
                              
                              {currentCorrection.description && (
                                <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                                  <div className="flex items-center gap-2 mb-2">
                                    <Lightbulb className="h-5 w-5 text-blue-600" />
                                    <h4 className="font-medium text-blue-800">Notes pédagogiques</h4>
                                  </div>
                                  <p className="text-blue-700 text-sm">{currentCorrection.description}</p>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="p-8 text-center">
                              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                              <h3 className="font-semibold mb-2">Chargement...</h3>
                              <p className="text-muted-foreground">
                                Chargement de la correction en cours
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-8 text-center">
                          <Lock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                          <h3 className="font-semibold mb-2">Accès restreint</h3>
                          <p className="text-muted-foreground mb-4">
                            Entrez le code d'accès pour consulter la correction
                          </p>
                          <Button onClick={() => setShowCodeModal(true)}>
                            <Lock className="h-4 w-4 mr-2" />
                            Entrer le code
                          </Button>
                        </div>
                      )}
                    </TabsContent>
                  )}
                </Tabs>
              </CardContent>
            </Card>

            {/* Comment Section */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <CommentSection contentType="exercise" contentId={exercise.id} />
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6 lg:space-y-8">
            {/* Author Card */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Créé par</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14 border-2 border-primary/10">
                      <AvatarImage src={exercise.teacherAvatar} alt={exercise.teacherName} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        <User className="h-6 w-6" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-semibold">{exercise.teacherName}</h4>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-3">
                    <Button variant="outline" className="w-full" asChild>
                      <Link to={`/profile/${exercise.teacherId}`} className="flex items-center justify-center gap-2">
                        <User className="h-4 w-4" />
                        Voir le profil
                      </Link>
                    </Button>
                    <div className="w-full">
                      <SubscribeButton
                        targetUserId={exercise.teacherId}
                        targetUserName={exercise.teacherName}
                        showCount={true}
                      />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Exercise Details */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Informations</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Type</span>
                    <span className="font-medium flex items-center gap-1.5">
                      <ContentIcon className="h-4 w-4" />
                      {contentTypeLabels[exercise.typeFile] || exercise.typeFile}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Discipline</span>
                    <span className="font-medium">{exercise.discipline}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Visibilité</span>
                    <Badge variant={isPrivate ? "outline" : "secondary"} className={isPrivate ? "bg-orange-50 text-orange-700 border-orange-200" : ""}>
                      {isPrivate ? 'Privé' : 'Public'}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Correction</span>
                    <Badge variant={exercise.hasCorrection ? "outline" : "secondary"} className={exercise.hasCorrection ? "bg-green-50 text-green-700 border-green-200" : "bg-muted"}>
                      {exercise.hasCorrection ? 'Disponible' : 'Non disponible'}
                    </Badge>
                  </div>
                  

                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Téléchargement</span>
                    <Badge variant={exercise.isDownloadable ? "outline" : "secondary"} className={exercise.isDownloadable ? "bg-blue-50 text-blue-700 border-blue-200" : "bg-muted"}>
                      {exercise.isDownloadable ? 'Autorisé' : 'Interdit'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Actions rapides</h3>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={() => setShowReportModal(true)}
                  >
                    <Flag className="h-4 w-4 mr-3" />
                    Signaler cet exercice
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={handleShare}
                    disabled={isSharing}
                  >
                    <Share2 className="h-4 w-4 mr-3" />
                    Partager cet exercice
                  </Button>
                  
                  {exercise.isDownloadable && canAccess && (
                    <Button 
                      variant="outline" 
                      className="w-full justify-start"
                      onClick={() => handleDownload('exercise')}
                    >
                      <Download className="h-4 w-4 mr-3" />
                      Télécharger l'exercice
                    </Button>
                  )}
                  
                  {exercise.hasCorrection && canAccess && (
                    <Button 
                      variant="outline" 
                      className="w-full justify-start"
                      onClick={() => handleAccessContent('correction')}
                    >
                      <CheckCircle className="h-4 w-4 mr-3" />
                      Voir la correction
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

           
          </div>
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
    </PageWrapper>
  );
};

export default ExerciseDetail;