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
  Eye,
  Heart,
  Flag,
  User,
  BookOpen,
  Clock,
  Share2,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Fonction pour obtenir l'image par défaut
const getDefaultImage = (fileType: string): string => {
  const defaultImages: Record<string, string> = {
    video: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iIzJjMTk0ZSIvPjxjaXJjbGUgY3g9IjQwMCIgY3k9IjMwMCIgcj0iODAiIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4yIi8+PHBhdGggZD0iTTM3MCAyNTBsODAgNTAtODAgNTB6IiBmaWxsPSIjZmZmZmZmIi8+PC9zdmc+',
    pdf: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iI2VmNDQ0NCIvPjxyZWN0IHg9IjI1MCIgeT0iMTUwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjMwMCIgcng9IjEwIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9IjAuMiIvPjx0ZXh0IHg9IjQwMCIgeT0iMzIwIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iODAiIGZvbnQtd2VpZ2h0PSJib2xkIiBmaWxsPSIjZmZmZmZmIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj5QREY8L3RleHQ+PC9zdmc+',
    document: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iODAwIiBoZWlnaHQ9IjYwMCIgZmlsbD0iIzI1NjNlYiIvPjxyZWN0IHg9IjI1MCIgeT0iMTAwIiB3aWR0aD0iMzAwIiBoZWlnaHQ9IjQwMCIgcng9IjEwIiBmaWxsPSIjZmZmZmZmIiBmaWxsLW9wYWNpdHk9IjAuMiIvPjxyZWN0IHg9IjMwMCIgeT0iMTgwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI2ZmZmZmZiIvPjxyZWN0IHg9IjMwMCIgeT0iMjIwIiB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI2ZmZmZmZiIvPjxyZWN0IHg9IjMwMCIgeT0iMjYwIiB3aWR0aD0iMTUwIiBoZWlnaHQ9IjE0IiByeD0iNyIgZmlsbD0iI2ZmZmZmZiIvPjwvc3ZnPg==',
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
  const [isSharing, setIsSharing] = useState(false);

  useEffect(() => {
    if (id) {
      fetchCourse(id);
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

  useEffect(() => {
    if (course && !hasViewed && id) {
      trackView('course', id, course.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      viewSyncService.queueView(id, 'course');
      setHasViewed(true);
    }
  }, [course, hasViewed, id, user]);

  const handleCodeSubmit = (code: string) => {
    if (code === course?.invitationCode) {
      setHasAccess(true);
      setShowCodeModal(false);
      toast.success('Accès autorisé !');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleAccessContent = () => {
    if (!course) return;
    if (!canAccess) {
      setShowCodeModal(true);
      return;
    }
    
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
    if (!course) return;
    
    if (!course.isDownloadable) {
      toast.error('Le téléchargement n\'est pas autorisé pour ce cours');
      return;
    }

    if (!canAccess) {
      setShowCodeModal(true);
      return;
    }

    incrementDownloadCount(course.id);
    
    const firstUploadedFile = course.mediaItems?.find(item => item.sourceType === 'upload');
    const urlToDownload = firstUploadedFile?.url || course.mediaUrls?.[0];
    
    if (urlToDownload) {
      try {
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
          
          setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
        } else {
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
    if (!course) return;
    incrementDownloadCount(course.id);
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'download';
    link.target = '_blank';
    link.click();
    toast.success('Téléchargement en cours...');
  };

  const handleLike = async () => {
    if (!user || !course) {
      toast.error('Vous devez être connecté pour aimer un cours');
      return;
    }

    try {
      await toggleLike(course.id, user.id);
      toast.success(isLiked ? 'Cours retiré des favoris' : 'Cours ajouté aux favoris');
      await fetchCourse(course.id);
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleShare = async () => {
    if (!course) return;
    
    setIsSharing(true);
    const shareData = {
      title: course.title,
      text: course.description?.substring(0, 100) + '...',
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

  if (loading) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="min-h-[60vh] flex flex-col items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
          <p className="text-muted-foreground">Chargement du cours...</p>
        </div>
      </PageWrapper>
    );
  }

  if (!course) {
    return (
      <PageWrapper withWhiteContainer>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-6">
            <BookOpen className="h-10 w-10 text-muted-foreground" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Cours non trouvé</h1>
          <p className="text-muted-foreground mb-6 max-w-md">
            Le cours demandé n'existe pas ou n'est pas accessible.
          </p>
          <Button asChild className="px-6">
            <Link to="/courses" className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              Retour aux cours
            </Link>
          </Button>
        </div>
      </PageWrapper>
    );
  }

  const ContentIcon = contentTypeIcons[course.typeFile];
  const isPrivate = course.visibility === 'private';
  const canAccess = !isPrivate || hasAccess;

  return (
    <PageWrapper withWhiteContainer>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {/* Breadcrumb */}
        <nav className="mb-6 lg:mb-8">
          <ol className="flex items-center text-sm text-muted-foreground">
            <li>
              <Link to="/courses" className="hover:text-primary transition-colors">
                Cours
              </Link>
            </li>
            <ChevronRight className="h-4 w-4 mx-2" />
            <li className="font-medium text-primary truncate max-w-xs md:max-w-md">
              {course.title}
            </li>
          </ol>
        </nav>

        <div className="grid lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6 lg:space-y-8">
            {/* Hero Section */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/5 via-primary/10 to-primary/5 p-6 lg:p-8">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-16 translate-x-16"></div>
              <div className="absolute bottom-0 left-0 w-24 h-24 bg-primary/5 rounded-full translate-y-12 -translate-x-12"></div>
              
              <div className="relative">
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">
                    {course.discipline}
                  </Badge>
                  <Badge variant="outline" className="flex items-center gap-1.5">
                    <ContentIcon className="h-3.5 w-3.5" />
                    {contentTypeLabels[course.typeFile]}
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
                  {course.title}
                </h1>

                <p className="text-lg text-muted-foreground leading-relaxed mb-6">
                  {course.description}
                </p>

                {/* Stats Bar */}
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-6">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Publié le {new Date(course.publishedAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Eye className="h-4 w-4" />
                    <span>{statistics?.viewsCount || 0} vues</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Download className="h-4 w-4" />
                    <span>{statistics?.downloadCount || 0} téléchargements</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-3">
                  {canAccess ? (
                    <>
                      <Button 
                        size="lg" 
                        onClick={handleAccessContent}
                        className="bg-primary hover:bg-primary/90 shadow-lg"
                      >
                        <ExternalLink className="h-5 w-5 mr-2" />
                        {course.typeFile === 'link' ? 'Ouvrir le lien' : 'Consulter le contenu'}
                      </Button>
                      
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button 
                              size="lg" 
                              variant={isLiked ? "default" : "outline"}
                              onClick={handleLike}
                              className={`transition-all ${isLiked ? 'bg-red-500 hover:bg-red-600' : ''}`}
                            >
                              <Heart className={`h-5 w-5 mr-2 ${isLiked ? 'fill-current' : ''}`} />
                              {likeCount}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{isLiked ? 'Retirer des favoris' : 'Ajouter aux favoris'}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>

                      {course.isDownloadable && (
                        <Button 
                          size="lg" 
                          variant="outline" 
                          onClick={handleDownload}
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
                      className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700"
                    >
                      <Lock className="h-5 w-5 mr-2" />
                      Entrer le code d'accès
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Media Display */}
            {canAccess && (
              <Card className="border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="mb-6">
                    <h2 className="text-xl font-semibold mb-2">Contenu du cours</h2>
                    <p className="text-muted-foreground">Accédez à toutes les ressources de ce cours</p>
                  </div>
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
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <CommentSection contentType="course" contentId={course.id} />
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6 lg:space-y-8">
            {/* Author Card */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Auteur du cours</h3>
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14 border-2 border-primary/10">
                      <AvatarImage src={course.teacherAvatar} alt={course.teacherName} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        <User className="h-6 w-6" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <h4 className="font-semibold">{course.teacherName}</h4>
                   
                    </div>
                  </div>
                  
                  {user?.id !== course.teacherId && (
                    <>
                      <Separator />
                      <div className="space-y-3">
                        <Button variant="outline" className="w-full" asChild>
                          <Link to={`/profile/${course.teacherId}`} className="flex items-center justify-center gap-2">
                            <User className="h-4 w-4" />
                            Voir le profil
                          </Link>
                        </Button>
                        <SubscribeButton
                          targetUserId={course.teacherId}
                          targetUserName={course.teacherName}
                          showCount={true}
                          className="w-full"
                        />
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Course Details */}
            <Card className="border shadow-sm">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Détails du cours</h3>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Type de contenu</span>
                    <span className="font-medium flex items-center gap-1.5">
                      <ContentIcon className="h-4 w-4" />
                      {contentTypeLabels[course.typeFile]}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Visibilité</span>
                    <Badge variant={isPrivate ? "outline" : "secondary"} className={isPrivate ? "bg-orange-50 text-orange-700 border-orange-200" : ""}>
                      {isPrivate ? 'Privé' : 'Public'}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Discipline</span>
                    <span className="font-medium">{course.discipline}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Téléchargements</span>
                    <span className="font-medium">{statistics?.downloadCount || 0}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Likes</span>
                    <span className="font-medium">{likeCount}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Vues</span>
                    <span className="font-medium">{statistics?.viewsCount || 0}</span>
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
                    Signaler ce cours
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full justify-start"
                    onClick={handleShare}
                    disabled={isSharing}
                  >
                    <Share2 className="h-4 w-4 mr-3" />
                    Partager ce cours
                  </Button>
                  
                  {course.isDownloadable && canAccess && (
                    <Button 
                      variant="outline" 
                      className="w-full justify-start"
                      onClick={handleDownload}
                    >
                      <Download className="h-4 w-4 mr-3" />
                      Télécharger le cours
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
        contentTitle={course.title}
      />
      
      <ReportModal
        open={showReportModal}
        onOpenChange={setShowReportModal}
        contentType="course"
        contentId={course.id}
        contentTitle={course.title}
      />
    </PageWrapper>
  );
};

export default CourseDetail;