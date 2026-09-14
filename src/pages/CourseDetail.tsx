import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FileQuestion, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { DocumentHeader } from '@/components/detail/DocumentHeader';
import { DocumentActions, DocumentInfo } from '@/components/detail/DocumentPanels';
import { SimilarDocuments } from '@/components/detail/SimilarDocuments';
import { DetailSkeleton } from '@/components/detail/DetailSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useCourseStore } from '@/store/courseStore';
import { useAuthStore } from '@/store/authStore';
import { statisticsService } from '@/services/statisticsService';
import { trackView } from '@/services/viewService';
import { viewSyncService } from '@/services/viewSyncService';
import { openDocument, downloadDocument, shareCurrentPage } from '@/lib/documentActions';
import { bookLabel, getBookType, isBook } from '@/lib/books';
import type { CourseStatistics } from '@/types';

/** Fiche d'un cours ou d'un ouvrage : même collection, vocabulaire adapté. */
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
    // L'auteur qui relit son document, ou un document personnel, n'ajoute pas de vue.
    if (user?.id !== course.teacherId && course.visibility !== 'personal') viewSyncService.queueView(id, 'course');
    setViewed(true);
  }, [course, id, viewed, user]);

  // Le store garde la dernière fiche ouverte : on attend celle demandée.
  if ((loading && !course) || (course && course.id !== id)) return <DetailSkeleton />;

  if (!course) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={FileQuestion}
          title="Ce document est introuvable"
          description="Il a peut-être été retiré par son auteur, ou l'adresse est incorrecte."
          action={
            <Button asChild>
              <Link to="/courses">Retour à la bibliothèque</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const book = isBook(course);
  const sectionTo = book ? '/ouvrages' : '/courses';
  const isPrivate = course.visibility === 'private';
  const isPersonal = course.visibility === 'personal';
  const isOwner = user?.id === course.teacherId;
  const canAccess = !isPrivate || unlocked || isOwner;
  const isLiked = Boolean(user && statistics?.likedBy?.includes(user.id));

  const bookRows =
    book && course.book
      ? [
          { label: 'Type', value: getBookType(course.book.type).label },
          ...(course.book.author ? [{ label: 'Auteur', value: course.book.author }] : []),
          ...(course.book.publisher ? [{ label: 'Éditeur', value: course.book.publisher }] : []),
          ...(course.book.year ? [{ label: 'Année', value: <span className="font-numeric">{course.book.year}</span> }] : []),
        ]
      : [];

  const handleCodeSubmit = (code: string) => {
    if (code === course.invitationCode) {
      setUnlocked(true);
      setCodeModalOpen(false);
      toast.success('Accès autorisé');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleDownload = async () => {
    if (!canAccess) {
      setCodeModalOpen(true);
      return;
    }
    if (!course.isDownloadable) {
      toast.error("L'auteur n'autorise pas le téléchargement de ce document");
      return;
    }
    const ok = await downloadDocument(course, course.title);
    if (ok) {
      incrementDownloadCount(course.id);
      setStatistics((current) => (current ? { ...current, downloadCount: current.downloadCount + 1 } : current));
    }
  };

  const handleMediaDownload = (url: string, name: string) => {
    incrementDownloadCount(course.id);
    downloadDocument({ directUrl: url }, name);
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Connectez-vous pour ajouter ce document à vos favoris');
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
    <div className="page-container py-6 md:py-8">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <DocumentHeader
            sectionTo={sectionTo}
            sectionLabel={book ? 'Ouvrages' : 'Cours'}
            title={course.title}
            discipline={course.discipline}
            fileType={course.typeFile}
            publishedAt={course.publishedAt || course.createdAt}
            isPrivate={isPrivate}
            isPersonal={isPersonal}
            examLabel={book ? bookLabel(course.book) : undefined}
            authorId={course.teacherId}
            authorName={course.teacherName}
            authorAvatar={course.teacherAvatar}
            views={statistics?.viewsCount}
            downloads={statistics?.downloadCount}
            likes={statistics?.likeCount}
            actions={
              <DocumentActions
                canAccess={canAccess}
                isPrivate={isPrivate}
                isDownloadable={course.isDownloadable}
                isLiked={isLiked}
                onUnlock={() => setCodeModalOpen(true)}
                onDownload={handleDownload}
                onLike={handleLike}
                onShare={isPersonal ? undefined : () => shareCurrentPage(course.title, course.description)}
                onReport={isPersonal ? undefined : () => setReportOpen(true)}
              />
            }
          />

          {/* La liseuse : le document posé sur un fond gris, comme sur une table */}
          <div className="mt-7 rounded-xl bg-surface p-3 sm:p-5">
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
                icon={Lock}
                title="Document réservé"
                description="Ce document n'est accessible qu'avec le code communiqué par son auteur."
                action={<Button onClick={() => setCodeModalOpen(true)}>Saisir le code d'accès</Button>}
                className="border-none bg-transparent"
              />
            )}
          </div>

          {course.description && (
            <section className="mt-10 max-w-3xl" aria-labelledby="description-document">
              <h2 id="description-document" className="text-lg">
                Description
              </h2>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-foreground/85">
                {course.description}
              </p>
            </section>
          )}

          {canAccess && (
            <p className="mt-8 text-sm text-muted-foreground">
              Le document ne s'affiche pas ?{' '}
              <button onClick={() => openDocument(course)} className="link-underline">
                Ouvrez-le dans un nouvel onglet
              </button>
              .
            </p>
          )}
        </div>

        <aside className="space-y-10">
          <DocumentInfo
            sectionTo={sectionTo}
            discipline={course.discipline}
            fileType={course.typeFile}
            publishedAt={course.publishedAt || course.createdAt}
            updatedAt={course.updatedAt}
            isDownloadable={course.isDownloadable}
            isPrivate={isPrivate}
            isPersonal={isPersonal}
            extraRows={bookRows}
          />
          <SimilarDocuments
            kind="course"
            variant={book ? 'book' : 'course'}
            discipline={course.discipline}
            excludeId={course.id}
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
