import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { BookOpen, FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { DocumentHeader } from '@/components/detail/DocumentHeader';
import { DocumentSidebar } from '@/components/detail/DocumentSidebar';
import { EmptyState } from '@/components/common/EmptyState';
import { DetailSkeleton } from '@/components/detail/DetailSkeleton';
import { useCourseStore } from '@/store/courseStore';
import { useAuthStore } from '@/store/authStore';
import { statisticsService } from '@/services/statisticsService';
import { trackView } from '@/services/viewService';
import { viewSyncService } from '@/services/viewSyncService';
import { openDocument, downloadDocument, shareCurrentPage } from '@/lib/documentActions';
import type { CourseStatistics } from '@/types';

const CourseDetail = () => {
  const { id } = useParams();
  const { user } = useAuthStore();
  const { currentCourse: course, loading, fetchCourse, incrementDownloadCount, toggleLike } = useCourseStore();

  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [viewed, setViewed] = useState(false);
  const [statistics, setStatistics] = useState<CourseStatistics | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchCourse(id);
    statisticsService.getCourseStatistics(id).then(setStatistics);
  }, [id, fetchCourse]);

  useEffect(() => {
    if (!course || !id || viewed) return;
    trackView('course', id, course.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
    viewSyncService.queueView(id, 'course');
    setViewed(true);
  }, [course, id, viewed, user]);

  if (loading && !course) return <DetailSkeleton />;

  if (!course) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={FileQuestion}
          title="Ce cours est introuvable"
          description="Il a peut-être été retiré par son auteur, ou l'adresse est incorrecte."
          action={
            <Button asChild>
              <Link to="/courses">Retour aux cours</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const isPrivate = course.visibility === 'private';
  const isOwner = user?.id === course.teacherId;
  const canAccess = !isPrivate || unlocked || isOwner;
  const isLiked = Boolean(user && statistics?.likedBy?.includes(user.id));

  const requireAccess = (action: () => void) => {
    if (!canAccess) {
      setCodeModalOpen(true);
      return;
    }
    action();
  };

  const handleCodeSubmit = (code: string) => {
    if (code === course.invitationCode) {
      setUnlocked(true);
      setCodeModalOpen(false);
      toast.success('Accès autorisé');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleDownload = () =>
    requireAccess(async () => {
      if (!course.isDownloadable) {
        toast.error("L'auteur n'autorise pas le téléchargement de ce document");
        return;
      }
      const ok = await downloadDocument(course, course.title);
      if (ok) {
        incrementDownloadCount(course.id);
        setStatistics((current) =>
          current ? { ...current, downloadCount: current.downloadCount + 1 } : current,
        );
      }
    });

  const handleMediaDownload = (url: string, name: string) => {
    incrementDownloadCount(course.id);
    downloadDocument({ directUrl: url }, name);
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Connectez-vous pour ajouter ce cours à vos favoris');
      return;
    }
    try {
      const { liked, likeCount } = await toggleLike(course.id, user.id);
      setStatistics((current) =>
        current
          ? {
              ...current,
              likeCount,
              likedBy: liked
                ? [...(current.likedBy ?? []), user.id]
                : (current.likedBy ?? []).filter((entry) => entry !== user.id),
            }
          : current,
      );
    } catch {
      toast.error('La mise à jour a échoué');
    }
  };

  return (
    <div className="page-container py-10 md:py-14">
      <DocumentHeader
        backTo="/courses"
        backLabel="Tous les cours"
        title={course.title}
        description={course.description}
        discipline={course.discipline}
        fileType={course.typeFile}
        publishedAt={course.publishedAt || course.createdAt}
        isPrivate={isPrivate}
        authorId={course.teacherId}
        authorName={course.teacherName}
        authorAvatar={course.teacherAvatar}
        views={statistics?.viewsCount}
        downloads={statistics?.downloadCount}
        likes={statistics?.likeCount}
      />

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {canAccess ? (
            <MediaDisplay
              mediaItems={course.mediaItems}
              externalLinks={course.externalLinks}
              youtubeLinks={course.youtubeLinks}
              mediaUrls={course.mediaUrls}
              isDownloadable={course.isDownloadable}
              canAccess={canAccess}
              onDownload={handleMediaDownload}
            />
          ) : (
            <EmptyState
              icon={BookOpen}
              title="Contenu réservé"
              description="Ce cours n'est accessible qu'avec le code communiqué par son auteur."
              action={<Button onClick={() => setCodeModalOpen(true)}>Saisir le code d'accès</Button>}
            />
          )}
        </div>

        <aside className="lg:col-span-4">
          <DocumentSidebar
            discipline={course.discipline}
            fileType={course.typeFile}
            publishedAt={course.publishedAt || course.createdAt}
            updatedAt={course.updatedAt}
            isDownloadable={course.isDownloadable}
            isPrivate={isPrivate}
            canAccess={canAccess}
            isLiked={isLiked}
            onDownload={handleDownload}
            onOpen={() => requireAccess(() => openDocument(course))}
            onLike={handleLike}
            onShare={() => shareCurrentPage(course.title, course.description)}
            onReport={() => setReportOpen(true)}
          />
        </aside>
      </div>

      <InvitationCodeModal
        isOpen={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        onSubmit={handleCodeSubmit}
        contentTitle={course.title}
      />
      <ReportModal
        open={reportOpen}
        onOpenChange={setReportOpen}
        contentType="course"
        contentId={course.id}
        contentTitle={course.title}
      />
    </div>
  );
};

export default CourseDetail;
