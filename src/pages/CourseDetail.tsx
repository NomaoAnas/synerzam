import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { FileQuestion, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { DocumentHeader } from '@/components/detail/DocumentHeader';
import { DocumentDescription, type DocumentFact } from '@/components/detail/DocumentPanels';
import { AuthorCard, DocumentAside } from '@/components/detail/DocumentAside';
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
import { getDiscipline, getFileType } from '@/lib/content';
import { libraryPath } from '@/lib/library';
import type { CourseStatistics } from '@/types';

import { t } from '@/i18n';
/**
 * Fiche d'un cours ou d'un ouvrage, sur une seule colonne : l'en-tête et le
 * geste attendu, le document en grand, quelques repères, puis de quoi
 * continuer à lire.
 */
const CourseDetail = () => {
  const { id } = useParams();
  const { user, initialized } = useAuthStore();
  const { currentCourse: course, loading, fetchCourse, incrementDownloadCount, toggleLike } = useCourseStore();

  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  // Document déjà traité pour le compteur de vues (la page sert à plusieurs documents).
  const [viewedId, setViewedId] = useState<string>();
  const [statistics, setStatistics] = useState<CourseStatistics | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchCourse(id);
    statisticsService.getCourseStatistics(id).then(setStatistics);
  }, [id, fetchCourse]);

  // Une vue par document, par appareil et par jour. On attend que la session
  // soit connue : l'auteur qui relit son propre document n'en ajoute pas.
  useEffect(() => {
    if (!course || course.id !== id || !id || viewedId === id || !initialized) return;
    setViewedId(id);
    if (user?.id === course.teacherId) return;
    viewSyncService.queueView(id, 'course').then((counted) => {
      if (!counted) return;
      trackView('course', id, course.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      // Le compteur affiché inclut aussitôt cette vue : pas de saut à la visite suivante.
      statisticsService.getCourseStatistics(id).then(setStatistics);
    });
  }, [course, id, viewedId, user, initialized]);

  // Le store garde la dernière fiche ouverte : on attend celle demandée.
  if ((loading && !course) || (course && course.id !== id)) return <DetailSkeleton />;

  if (!course) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={FileQuestion}
          title={t('Ce document est introuvable')}
          description={t('Il a peut-être été retiré par son auteur, ou l\'adresse est incorrecte.')}
          action={
            <Button asChild>
              <Link to={libraryPath()}>{t('Retour à la bibliothèque')}</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const book = isBook(course);
  const isPrivate = course.visibility === 'private';
  const isOwner = user?.id === course.teacherId;
  const canAccess = !isPrivate || unlocked || isOwner;
  const isLiked = Boolean(user && statistics?.likedBy?.includes(user.id));
  const subject = getDiscipline(course.discipline);

  const source = {
    mediaItems: course.mediaItems,
    mediaUrls: course.mediaUrls,
    externalLinks: course.externalLinks,
    youtubeLinks: course.youtubeLinks,
    typeFile: course.typeFile,
    title: course.title,
  };

  const facts: DocumentFact[] = [
    {
      label: t('Matière'),
      value: (
        <Link to={libraryPath({ disciplines: [subject.value] })} className="hover:text-primary hover:underline">
          {subject.label}
        </Link>
      ),
    },
    ...(book && course.book
      ? [
          { label: t('Type'), value: getBookType(course.book.type).label },
          ...(course.book.author ? [{ label: t('Auteur'), value: course.book.author }] : []),
          ...(course.book.publisher ? [{ label: t('Éditeur'), value: course.book.publisher }] : []),
          ...(course.book.year ? [{ label: t('Année'), value: <span className="font-numeric">{course.book.year}</span> }] : []),
        ]
      : []),
    { label: t('Format'), value: getFileType(course.typeFile).label },
  ];

  const handleCodeSubmit = (code: string) => {
    if (code === course.invitationCode) {
      setUnlocked(true);
      setCodeModalOpen(false);
      toast.success(t('Accès autorisé'));
    } else {
      toast.error(t('Code incorrect'));
    }
  };

  const handleDownload = async () => {
    if (!canAccess) {
      setCodeModalOpen(true);
      return;
    }
    if (!course.isDownloadable) {
      toast.error(t('L\'auteur n\'autorise pas le téléchargement de ce document'));
      return;
    }
    const ok = await downloadDocument(course, course.title);
    if (ok) incrementDownloadCount(course.id);
  };

  const handleMediaDownload = (url: string, name: string) => {
    incrementDownloadCount(course.id);
    downloadDocument({ directUrl: url }, name);
  };

  const handleLike = async () => {
    if (!user) {
      toast.error(t('Connectez-vous pour ajouter ce document à vos favoris'));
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
      toast.error(t('La mise à jour a échoué'));
    }
  };

  return (
    <div className="page-container py-6 md:py-10">
      <article className="grid gap-x-10 gap-y-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <DocumentHeader
          kind={book ? 'book' : 'course'}
          title={course.title}
          discipline={course.discipline}
          publishedAt={course.publishedAt || course.createdAt}
          isPrivate={isPrivate}
          badge={book ? bookLabel(course.book) : undefined}
          badgeKind="book"
          authorId={course.teacherId}
          authorName={course.teacherName}
          authorAvatar={course.teacherAvatar}
          views={statistics?.viewsCount}
        />

        {/* À droite sur grand écran, sous le titre sur mobile : le geste qui convient */}
        <aside className="lg:col-start-2 lg:row-span-4 lg:row-start-1">
          <div className="lg:sticky lg:top-24">
            <DocumentAside
              id={course.id}
              kind={book ? 'book' : 'course'}
              source={source}
              canAccess={canAccess}
              isPrivate={isPrivate}
              isDownloadable={course.isDownloadable}
              isLiked={isLiked}
              likes={statistics?.likeCount}
              downloads={statistics?.downloadCount}
              facts={facts}
              author={{ id: course.teacherId, name: course.teacherName, avatar: course.teacherAvatar }}
              onUnlock={() => setCodeModalOpen(true)}
              onDownload={handleDownload}
              onLike={handleLike}
              onShare={isPrivate ? undefined : () => shareCurrentPage(course.title, course.description)}
              onOpen={canAccess ? () => openDocument(course) : undefined}
              onReport={() => setReportOpen(true)}
            />
          </div>
        </aside>

        {/* Le document, posé sur un fond gris comme sur une table */}
        <div className="min-w-0 rounded-2xl border border-border bg-surface p-2 sm:p-4 lg:col-start-1">
          {canAccess ? (
            <MediaDisplay
              mediaItems={course.mediaItems}
              externalLinks={course.externalLinks}
              youtubeLinks={course.youtubeLinks}
              mediaUrls={course.mediaUrls}
              typeFile={course.typeFile}
              title={course.title}
              isDownloadable={course.isDownloadable}
              canAccess={canAccess}
              onDownload={handleMediaDownload}
            />
          ) : (
            <EmptyState
              icon={Lock}
              title={t('Document réservé')}
              description={t('Ce document n\'est accessible qu\'avec le code communiqué par son auteur.')}
              action={<Button onClick={() => setCodeModalOpen(true)}>{t('Saisir le code d\'accès')}</Button>}
              className="border-none bg-transparent"
            />
          )}
        </div>

        <div className="lg:col-start-1">
          <DocumentDescription description={course.description} />
        </div>

        <div className="lg:hidden">
          <AuthorCard id={course.id} author={{ id: course.teacherId, name: course.teacherName, avatar: course.teacherAvatar }} />
        </div>
      </article>

      <div className="mt-16">
        <SimilarDocuments
          kind="course"
          variant={book ? 'book' : 'course'}
          discipline={course.discipline}
          excludeId={course.id}
        />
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
