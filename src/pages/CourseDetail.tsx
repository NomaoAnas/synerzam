import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { CommentSection } from '@/components/CommentSection';
import { SubscribeButton } from '@/components/SubscribeButton';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { useCourseStore } from '@/store/courseStore';
import { useAuthStore } from '@/store/authStore';
import { trackView } from '@/services/viewService';
import { statisticsService } from '@/services/statisticsService';
import { viewSyncService } from '@/services/viewSyncService';
import type { CourseStatistics } from '@/types';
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
  const [statistics, setStatistics] = useState<CourseStatistics | null>(null);

  useEffect(() => {
    if (id) {
      fetchCourse(id);
      // Charger les statistiques
      statisticsService.getCourseStatistics(id).then(stats => {
        setStatistics(stats);
        setLikeCount(stats.likeCount);
      });
    }
  }, [id, fetchCourse]);

  useEffect(() => {
    if (statistics && user) {
      setIsLiked(statistics.likedBy?.includes(user.id) || false);
    } else {
      setIsLiked(false);
    }
  }, [statistics, user]);

  // Track view once per session with IP/location data
  useEffect(() => {
    if (course && !hasViewed && id) {
      trackView('course', id, course.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      // Utiliser viewSyncService au lieu de incrementViewCount
      viewSyncService.queueView(id, 'course');
      setHasViewed(true);
    }
  }, [course, hasViewed, id, user]);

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
    
    // Priorité : mediaItems, puis externalLinks/youtubeLinks, puis mediaUrls
    if (course.mediaItems && course.mediaItems.length > 0) {
      window.open(course.mediaItems[0].url, '_blank', 'noopener,noreferrer');
      toast.success('Ouverture du contenu...');
    } else if (course.externalLinks && course.externalLinks.length > 0) {
      window.open(course.externalLinks[0], '_blank', 'noopener,noreferrer');
      toast.success('Ouverture du lien...');
    } else if (course.youtubeLinks && course.youtubeLinks.length > 0) {
      window.open(course.youtubeLinks[0], '_blank', 'noopener,noreferrer');
      toast.success('Ouverture de la vidéo...');
    } else if (course.mediaUrls && course.mediaUrls.length > 0) {
      window.open(course.mediaUrls[0], '_blank', 'noopener,noreferrer');
      toast.success('Ouverture du contenu...');
    }
  };

  const handleDownload = async () => {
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
    
    // Download the first media file (only uploaded files, not external links)
    const firstUploadedFile = course.mediaItems?.find(item => item.sourceType === 'upload');
    const urlToDownload = firstUploadedFile?.url || course.mediaUrls?.[0];
    
    if (urlToDownload) {
      try {
        // Pour les vidéos, forcer le téléchargement
        if (course.typeFile === 'video') {
          const response = await fetch(urlToDownload);
          const blob = await response.blob();
          const blobUrl = window.URL.createObjectURL(blob);
          
          const link = document.createElement('a');
          link.href = blobUrl;
          link.download = firstUploadedFile?.name || course.title || 'video';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          
          // Libérer la mémoire
          setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
        } else {
          // Pour les autres fichiers, téléchargement normal
          const link = document.createElement('a');
          link.href = urlToDownload;
          link.download = firstUploadedFile?.name || course.title || 'download';
          link.target = '_blank';
          link.click();
        }
        toast.success('Téléchargement en cours...');
      } catch (error) {
        console.error('Download error:', error);
        toast.error('Erreur lors du téléchargement');
      }
    }
  };
  
  const handleMediaDownload = (url: string, name: string) => {
    incrementDownloadCount(course.id);
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'download';
    link.target = '_blank';
    link.click();
    toast.success('Téléchargement en cours...');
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
      <div className="max-w-7xl mx-auto">
        <Button variant="ghost" asChild className="mb-6 hover:bg-purple-50 transition-colors">
          <Link to="/courses" className="flex items-center gap-2 text-purple-600">
            <ArrowLeft className="h-4 w-4" />
            <span className="font-medium">Retour aux cours</span>
          </Link>
        </Button>

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Info Card avec design moderne */}
          <Card className="shadow-xl border-0 overflow-hidden bg-white">
            {/* Barre décorative */}
            <div className="h-2 bg-purple-600" />
            
            <CardContent className="pt-6 pb-8 px-6 sm:px-8">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-6">
                <Badge className="bg-purple-600 text-white border-0 shadow-md px-3 py-1">
                  {course.discipline}
                </Badge>
                <Badge className="bg-blue-600 text-white border-0 shadow-md px-3 py-1 gap-1.5">
                  <ContentIcon className="h-3.5 w-3.5" />
                  {contentTypeLabels[course.typeFile]}
                </Badge>
                {course.visibility === 'public' ? (
                  <Badge className="bg-green-600 text-white border-0 shadow-md px-3 py-1">
                    <Globe className="mr-1 h-3.5 w-3.5" />
                    Public
                  </Badge>
                ) : (
                  <Badge className="bg-orange-600 text-white border-0 shadow-md px-3 py-1">
                    <Lock className="mr-1 h-3.5 w-3.5" />
                    Privé
                  </Badge>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-display mb-4 text-gray-900 leading-tight">
                {course.title}
              </h1>

              <p className="text-gray-600 leading-relaxed mb-8 text-base sm:text-lg">
                {course.description}
              </p>

              {/* Actions buttons avec design amélioré */}
              <div className="flex flex-wrap gap-3">
                {canAccess ? (
                  <>
                    {course.typeFile === 'link' && (
                      <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300" onClick={handleAccessContent}>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Ouvrir le lien
                      </Button>
                    )}
                    {course.typeFile !== 'video' && course.typeFile !== 'link' && (
                      <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300" onClick={handleAccessContent}>
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Consulter
                      </Button>
                    )}
                    {/* Bouton Like */}
                    <Button 
                      size="lg" 
                      variant={isLiked ? "default" : "outline"}
                      onClick={handleLike}
                      className={isLiked ? "bg-red-600 hover:bg-red-700 text-white shadow-lg" : "border-2 border-gray-300 hover:border-red-500 hover:bg-red-50 transition-all duration-300"}
                    >
                      <Heart className={`h-4 w-4 mr-2 ${isLiked ? 'fill-current' : ''}`} />
                      {likeCount} J'aime{likeCount > 1 ? 's' : ''}
                    </Button>
                    {course.isDownloadable && (
                      <Button size="lg" variant="outline" onClick={handleDownload} className="border-2 border-gray-300 hover:border-purple-500 hover:bg-purple-50 transition-all duration-300">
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

          {/* Media Display */}
          {canAccess && (
            <Card className="shadow-card">
              <CardContent className="pt-6">
                <MediaDisplay
                  mediaItems={course.mediaItems}
                  externalLinks={course.externalLinks}
                  youtubeLinks={course.youtubeLinks}
                  mediaUrls={course.mediaUrls}
                  isDownloadable={course.isDownloadable}
                  canAccess={canAccess}
                  onDownload={handleMediaDownload}
                />
              </CardContent>
            </Card>
          )}

          {/* Comment Section */}
          <CommentSection contentType="course" contentId={course.id} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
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
                    <p className="text-sm text-muted-foreground">Créateur</p>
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
                      <p className="text-sm text-muted-foreground">Créateur</p>
                    </div>
                  </Link>

                  <Button variant="outline" className="w-full mt-4" asChild>
                    <Link to={`/profile/${course.teacherId}`}>
                      Voir le profil
                    </Link>
                  </Button>
                  
                  <div className="mt-3">
                    <SubscribeButton
                      targetUserId={course.teacherId}
                      targetUserName={course.teacherName}
                      showCount={true}
                    />
                  </div>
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
                  <span>{statistics?.viewsCount || 0} vue{(statistics?.viewsCount || 0) > 1 ? 's' : ''}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Heart className="h-4 w-4" />
                  <span>{likeCount} j'aime{likeCount > 1 ? 's' : ''}</span>
                </div>
                {course.isDownloadable && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DownloadIcon className="h-4 w-4" />
                    <span>{statistics?.downloadCount || 0} téléchargement{(statistics?.downloadCount || 0) > 1 ? 's' : ''}</span>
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
