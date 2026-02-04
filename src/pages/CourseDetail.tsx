import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { useCourseStore } from '@/store/courseStore';
import { useAuthStore } from '@/store/authStore';
import { trackView } from '@/services/trackingService';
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
  Play,
  Loader2,
  Eye,
  Download as DownloadIcon,
  Heart,
  Flag,
} from 'lucide-react';
import { toast } from 'sonner';

// Fonction pour obtenir l'image par défaut
const getDefaultImage = (fileType: string): string => {
  const defaultImages: Record<string, string> = {
    video: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iIzRhMWQ5NiIvPjxjaXJjbGUgY3g9IjQwMCIgY3k9IjMwMCIgcj0iODAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4zIi8+PHBhdGggZD0iTTM3MCAyNTBsODAgNTAtODAgNTB6IiBmaWxsPSIjZmZmZmZmIi8+PC9zdmc+',
    pdf: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iI2RjMjYyNiIvPjxyZWN0IHg9IjI1MCIgeT0iMTUwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgcng9IjEwIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9IjAuMyIvPjx0ZXh0IHg9IjQwMCIgeT0iMzIwIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iODAiIGZvbnQtd2VpZ2h0PSJib2xkIiBmaWxsPSIjZmZmZmZmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5QREY8L3RleHQ+PC9zdmc+',
    audio: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iIzE1ODAzZCIvPjxjaXJjbGUgY3g9IjQwMCIgY3k9IjMwMCIgcj0iMTAwIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9IjAuMyIvPjxwYXRoIGQ9Ik0zNTAgMjUwaDMwdjEwMGgtMzB6TTQyMCAyNzBoMzB2NjBoLTMwek0zODUgMjYwaDMwdjgwaC0zMHoiIGZpbGw9IiNmZmZmZmYiLz48L3N2Zz4=',
    document: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iIzI1NjNlYiIvPjxyZWN0IHg9IjI1MCIgeT0iMTAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQwMCIgcng9IjEwIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9IjAuMyIvPjxyZWN0IHg9IjMwMCIgeT0iMTgwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI2ZmZmZmZiIvPjxyZWN0IHg9IjMwMCIgeT0iMjIwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI2ZmZmZmZiIvPjxyZWN0IHg9IjMwMCIgeT0iMjYwIiB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI2ZmZmZmZiIvPjwvc3ZnPg==',
    link: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iIzA4OTFiMiIvPjxjaXJjbGUgY3g9IjMwMCIgY3k9IjMwMCIgcj0iNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLXdpZHRoPSIxMiIvPjxjaXJjbGUgY3g9IjUwMCIgY3k9IjMwMCIgcj0iNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLXdpZHRoPSIxMiIvPjxsaW5lIHgxPSIzNDAiIHkxPSIzMDAiIHgyPSI0NjAiIHkyPSIzMDAiIHN0cm9rZT0iI2ZmZmZmZiIgc3Ryb2tlLXdpZHRoPSIxMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+',
  };
  return defaultImages[fileType] || defaultImages.document;
};

const contentTypeIcons = {
  pdf: FileText,
  document: File,
  video: Video,
  link: LinkIcon,
  image: File,
  audio: File,
};

const contentTypeLabels = {
  pdf: 'Document PDF',
  document: 'Document',
  video: 'Vidéo',
  link: 'Lien externe',
  image: 'Image',
  audio: 'Audio',
};

const CourseDetail = () => {
  const { id } = useParams();
  const { user } = useAuthStore();
  const { currentCourse: course, loading, fetchCourse, incrementViewCount, incrementDownloadCount, toggleLike } = useCourseStore();
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [hasViewed, setHasViewed] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);

  useEffect(() => {
    if (id) {
      fetchCourse(id);
    }
  }, [id, fetchCourse]);

  useEffect(() => {
    if (course && user) {
      setIsLiked(course.likedBy?.includes(user.id) || false);
      setLikeCount(course.likeCount || 0);
    } else if (course) {
      setIsLiked(false);
      setLikeCount(course.likeCount || 0);
    }
  }, [course, user]);

  // Track view once per session with IP/location data
  useEffect(() => {
    if (course && !hasViewed) {
      trackView(course.id, 'course', user?.id).then((isUniqueView) => {
        if (isUniqueView) {
          incrementViewCount(course.id, true);
        } else {
          incrementViewCount(course.id, false);
        }
        setHasViewed(true);
      }).catch((error) => {
        console.error('Error tracking view:', error);
        incrementViewCount(course.id, false);
        setHasViewed(true);
      });
    }
  }, [course, hasViewed, incrementViewCount, user]);

  if (loading) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageWrapper>
    );
  }

  if (!course) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="text-center py-20">
          <FileText className="mx-auto h-16 w-16 text-muted-foreground/50 mb-4" />
          <h1 className="text-2xl font-bold mb-2">Cours non trouvé</h1>
          <p className="text-muted-foreground mb-6">
            Le cours demandé n'existe pas ou n'est pas accessible.
          </p>
          <Button asChild>
            <Link to="/courses">Retour aux cours</Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const ContentIcon = contentTypeIcons[course.typeFile];
  const isPrivate = course.visibility === 'private';
  const canAccess = !isPrivate || hasAccess;

  const handleCodeSubmit = (code: string) => {
    if (code === course.invitationCode) {
      setHasAccess(true);
      setShowCodeModal(false);
      toast.success('Accès autorisé !');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleAccessContent = () => {
    if (!canAccess) {
      setShowCodeModal(true);
      return;
    }
    
    // Open the first media URL
    if (course.mediaUrls && course.mediaUrls.length > 0) {
      window.open(course.mediaUrls[0], '_blank');
      toast.success('Ouverture du contenu...');
    }
  };

  const handleDownload = () => {
    if (!course.isDownloadable) {
      toast.error('Le téléchargement n\'est pas autorisé pour ce cours');
      return;
    }

    if (!canAccess) {
      setShowCodeModal(true);
      return;
    }

    // Increment download count
    incrementDownloadCount(course.id);
    
    // Download the first media file
    if (course.mediaUrls && course.mediaUrls.length > 0) {
      // Create a temporary link element to trigger download
      const link = document.createElement('a');
      link.href = course.mediaUrls[0];
      link.download = course.title || 'download';
      link.target = '_blank';
      // For cross-origin files, this will open in new tab
      // For same-origin, it will download
      link.click();
      toast.success('Téléchargement en cours...');
    }
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Vous devez être connecté pour aimer un cours');
      return;
    }

    try {
      await toggleLike(course.id, user.id);
      // Le state sera mis à jour automatiquement via useEffect quand course change
      toast.success(isLiked ? 'Cours retiré des favoris' : 'Cours ajouté aux favoris');
      // Recharger le cours pour avoir les données à jour
      await fetchCourse(course.id);
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  return (
    <PageWrapper withWhiteContainer>
      <div>
        <Button variant="ghost" asChild className="mb-6">
          <Link to="/courses" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" />
            Retour aux cours
          </Link>
        </Button>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Thumbnail */}
          {course.mainImageUrl && (
            <div className="relative aspect-video rounded-2xl overflow-hidden shadow-elevated">
              <img
                src={course.mainImageUrl}
                alt={course.title}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent" />
              
              {/* Bouton Like */}
              <button
                onClick={handleLike}
                className="absolute top-4 right-4 p-3 rounded-full bg-white/90 backdrop-blur-sm hover:bg-white transition-all hover:scale-110 shadow-lg"
              >
                <Heart
                  className={`h-5 w-5 transition-colors ${
                    isLiked ? 'fill-red-500 text-red-500' : 'text-gray-700'
                  }`}
                />
              </button>
            
            {course.typeFile === 'video' && canAccess && (
              <button
                onClick={handleAccessContent}
                className="absolute inset-0 flex items-center justify-center group"
              >
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/90 text-primary-foreground transition-transform group-hover:scale-110">
                  <Play className="h-8 w-8 ml-1" />
                </div>
              </button>
            )}
          </div>
          )}

          {/* Info Card */}
          <Card className="shadow-card">
            <CardContent className="pt-6">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge variant="outline" className="text-sm">
                  {course.discipline}
                </Badge>
                <Badge variant="secondary" className="gap-1">
                  <ContentIcon className="h-3 w-3" />
                  {contentTypeLabels[course.typeFile]}
                </Badge>
                {course.visibility === 'public' ? (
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
                {course.title}
              </h1>

              <p className="text-muted-foreground leading-relaxed">
                {course.description}
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                {canAccess ? (
                  <>
                    {course.typeFile === 'link' ? (
                      <Button size="lg" className="gradient-primary" onClick={handleAccessContent}>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Ouvrir le lien
                      </Button>
                    ) : course.typeFile === 'video' ? (
                      <Button size="lg" className="gradient-primary" onClick={handleAccessContent}>
                        <Play className="h-4 w-4 mr-2" />
                        Regarder la vidéo
                      </Button>
                    ) : (
                      <>
                        <Button size="lg" className="gradient-primary" onClick={handleAccessContent}>
                          <ExternalLink className="h-4 w-4 mr-2" />
                          Consulter
                        </Button>
                      </>
                    )}
                    {/* Bouton Like */}
                    <Button 
                      size="lg" 
                      variant={isLiked ? "default" : "outline"}
                      onClick={handleLike}
                      className={isLiked ? "bg-red-500 hover:bg-red-600" : ""}
                    >
                      <Heart className={`h-4 w-4 mr-2 ${isLiked ? 'fill-current' : ''}`} />
                      {likeCount} J'aime{likeCount > 1 ? 's' : ''}
                    </Button>
                    {course.isDownloadable && (
                      <Button size="lg" variant="outline" onClick={handleDownload}>
                        <Download className="h-4 w-4 mr-2" />
                        Télécharger
                      </Button>
                    )}
                  </>
                ) : (
                  <Button size="lg" onClick={() => setShowCodeModal(true)} className="gradient-secondary">
                    <Lock className="h-4 w-4 mr-2" />
                    Entrer le code d'accès
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Teacher Card */}
          <Card className="shadow-soft">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4">
                {user?.id === course.teacherId ? 'Publié par vous' : 'Publié par'}
              </h3>
              {user?.id === course.teacherId ? (
                <div className="flex items-center gap-3">
                  <Avatar className="h-12 w-12">
                    <AvatarImage src={course.teacherAvatar} alt={course.teacherName} />
                    <AvatarFallback className="gradient-primary text-primary-foreground">
                      {course.teacherName.split(' ').map((n) => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">
                      {course.teacherName}
                    </p>
                    <p className="text-sm text-muted-foreground">Enseignant</p>
                  </div>
                </div>
              ) : (
                <>
                  <Link to={`/profile/${course.teacherId}`} className="flex items-center gap-3 group">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={course.teacherAvatar} alt={course.teacherName} />
                      <AvatarFallback className="gradient-primary text-primary-foreground">
                        {course.teacherName.split(' ').map((n) => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium group-hover:text-primary transition-colors">
                        {course.teacherName}
                      </p>
                      <p className="text-sm text-muted-foreground">Enseignant</p>
                    </div>
                  </Link>

                  <Button variant="outline" className="w-full mt-4" asChild>
                    <Link to={`/profile/${course.teacherId}`}>
                      Voir le profil
                    </Link>
                  </Button>
                </>
              )}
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
                    {new Date(course.publishedAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <ContentIcon className="h-4 w-4" />
                  <span>{contentTypeLabels[course.typeFile]}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Eye className="h-4 w-4" />
                  <span>{course.viewsCount} vue{course.viewsCount > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Heart className="h-4 w-4" />
                  <span>{likeCount} j'aime{likeCount > 1 ? 's' : ''}</span>
                </div>
                {course.isDownloadable && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DownloadIcon className="h-4 w-4" />
                    <span>{course.downloadCount} téléchargement{course.downloadCount > 1 ? 's' : ''}</span>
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
                  Signaler ce cours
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
        contentTitle={course.title}
      />
      
      <ReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        contentType="course"
        contentId={course.id}
        contentTitle={course.title}
      />
      </div>
    </PageWrapper>
  );
};

export default CourseDetail;
