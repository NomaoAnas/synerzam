import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, FileQuestion, Lock } from 'lucide-react';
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
import { useExerciseStore } from '@/store/exerciseStore';
import { useAuthStore } from '@/store/authStore';
import { statisticsService } from '@/services/statisticsService';
import { trackView } from '@/services/viewService';
import { viewSyncService } from '@/services/viewSyncService';
import { openDocument, downloadDocument, shareCurrentPage } from '@/lib/documentActions';
import { examLabel, getExamType, isExam } from '@/lib/exams';
import { getDiscipline, getFileType } from '@/lib/content';
import { libraryPath } from '@/lib/library';
import type { ExerciseStatistics } from '@/types';

import { t } from '@/i18n';
/**
 * Fiche d'un exercice ou d'un sujet, sur une seule colonne : l'en-tête et le
 * geste attendu, l'énoncé en grand, la correction juste dessous, quelques
 * repères, puis de quoi continuer à s'entraîner.
 */
const ExerciseDetail = () => {
  const { id } = useParams();
  const { user, initialized } = useAuthStore();
  const {
    currentExercise: exercise,
    currentCorrection,
    loading,
    fetchExercise,
    fetchCorrectionByExerciseId,
    incrementDownloadCount,
  } = useExerciseStore();

  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  // Document déjà traité pour le compteur de vues (la page sert à plusieurs documents).
  const [viewedId, setViewedId] = useState<string>();
  const [statistics, setStatistics] = useState<ExerciseStatistics | null>(null);

  // La fiche se charge par son identifiant : un lien direct doit fonctionner
  // sans avoir à parcourir la liste publique au préalable.
  useEffect(() => {
    if (!id) return;
    fetchExercise(id);
    statisticsService.getExerciseStatistics(id).then(setStatistics);
  }, [id, fetchExercise]);

  useEffect(() => {
    if (exercise?.hasCorrection && !exercise.correctionIncluded && id) {
      fetchCorrectionByExerciseId(id);
    }
  }, [exercise?.hasCorrection, exercise?.correctionIncluded, id, fetchCorrectionByExerciseId]);

  // Une vue par document, par appareil et par jour. On attend que la session
  // soit connue : l'auteur qui relit son propre document n'en ajoute pas.
  useEffect(() => {
    if (!exercise || exercise.id !== id || !id || viewedId === id || !initialized) return;
    setViewedId(id);
    if (user?.id === exercise.teacherId) return;
    viewSyncService.queueView(id, 'exercise').then((counted) => {
      if (!counted) return;
      trackView('exercise', id, exercise.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
      // Le compteur affiché inclut aussitôt cette vue : pas de saut à la visite suivante.
      statisticsService.getExerciseStatistics(id).then(setStatistics);
    });
  }, [exercise, id, viewedId, user, initialized]);

  // Le store garde la dernière fiche ouverte : on attend celle demandée.
  if ((loading && !exercise) || (exercise && exercise.id !== id)) return <DetailSkeleton />;

  if (!exercise) {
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

  const exam = isExam(exercise);
  const correctionWord = exam ? t('Corrigé') : t('Correction');
  const isPrivate = exercise.visibility === 'private';
  const isOwner = user?.id === exercise.teacherId;
  const canAccess = !isPrivate || unlocked || isOwner;
  const isLiked = Boolean(user && statistics?.likedBy?.includes(user.id));
  const separateCorrection = exercise.hasCorrection && !exercise.correctionIncluded;
  const subject = getDiscipline(exercise.discipline);

  const source = {
    mediaItems: exercise.mediaItems,
    mediaUrls: exercise.mediaUrls,
    externalLinks: exercise.externalLinks,
    youtubeLinks: exercise.youtubeLinks,
    typeFile: exercise.typeFile,
    title: exercise.title,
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
    ...(exam && exercise.exam
      ? [
          { label: t('Épreuve'), value: getExamType(exercise.exam.type).label },
          { label: t('Année'), value: <span className="font-numeric">{exercise.exam.year}</span> },
          ...(exercise.exam.session ? [{ label: t('Session'), value: exercise.exam.session }] : []),
          ...(exercise.exam.track ? [{ label: t('Section'), value: exercise.exam.track }] : []),
        ]
      : []),
    { label: t('Format'), value: getFileType(exercise.typeFile).label },
  ];

  const handleCodeSubmit = (code: string) => {
    if (code === exercise.invitationCode) {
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
    if (!exercise.isDownloadable) {
      toast.error(t('L\'auteur n\'autorise pas le téléchargement de ce document'));
      return;
    }
    const ok = await downloadDocument(exercise, exercise.title);
    if (ok) incrementDownloadCount(exercise.id);
  };

  const handleMediaDownload = (url: string, name: string) => {
    incrementDownloadCount(exercise.id);
    downloadDocument({ directUrl: url }, name);
  };

  const handleLike = async () => {
    if (!user) {
      toast.error(t('Connectez-vous pour ajouter ce document à vos favoris'));
      return;
    }
    try {
      const liked = await statisticsService.toggleExerciseLike(exercise.id, user.id);
      setStatistics((current) =>
        current
          ? {
              ...current,
              likeCount: current.likeCount + (liked ? 1 : -1),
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
          kind={exam ? 'exam' : 'exercise'}
          title={exercise.title}
          discipline={exercise.discipline}
          publishedAt={exercise.publishedAt || exercise.createdAt}
          isPrivate={isPrivate}
          hasCorrection={exercise.hasCorrection}
          badge={exam ? examLabel(exercise.exam, true) : undefined}
          badgeKind="exam"
          authorId={exercise.teacherId}
          authorName={exercise.teacherName}
          authorAvatar={exercise.teacherAvatar}
          views={statistics?.viewsCount}
        />

        {/* À droite sur grand écran, sous le titre sur mobile : le geste qui convient */}
        <aside className="lg:col-start-2 lg:row-span-4 lg:row-start-1">
          <div className="lg:sticky lg:top-24">
            <DocumentAside
              id={exercise.id}
              kind={exam ? 'exam' : 'exercise'}
              source={source}
              canAccess={canAccess}
              isPrivate={isPrivate}
              isDownloadable={exercise.isDownloadable}
              isLiked={isLiked}
              likes={statistics?.likeCount}
              downloads={statistics?.downloadCount}
              facts={facts}
              author={{ id: exercise.teacherId, name: exercise.teacherName, avatar: exercise.teacherAvatar }}
              onUnlock={() => setCodeModalOpen(true)}
              onDownload={handleDownload}
              onLike={handleLike}
              onShare={isPrivate ? undefined : () => shareCurrentPage(exercise.title, exercise.description)}
              onOpen={canAccess ? () => openDocument(exercise) : undefined}
              onReport={() => setReportOpen(true)}
            />
          </div>
        </aside>

        {/* L'énoncé, posé sur un fond gris comme sur une table */}
        <section className="min-w-0 lg:col-start-1" aria-label={exam ? t('Sujet') : t('Énoncé')}>
          <div className="rounded-2xl border border-border bg-surface p-2 sm:p-4">
            {canAccess ? (
              <MediaDisplay
                mediaItems={exercise.mediaItems}
                externalLinks={exercise.externalLinks}
                youtubeLinks={exercise.youtubeLinks}
                mediaUrls={exercise.mediaUrls}
                typeFile={exercise.typeFile}
                title={exercise.title}
                isDownloadable={exercise.isDownloadable}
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
        </section>

        {/* La correction, juste sous l'énoncé : dans le même fichier, ou à part */}
        {exercise.hasCorrection && canAccess && (
          <section className="min-w-0 lg:col-start-1" aria-labelledby="correction">
            <h2 id="correction" className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
              {correctionWord}
            </h2>
            <div className="mt-4">
              {exercise.correctionIncluded ? (
                <p className="rounded-xl border border-success/25 bg-success/5 p-4 text-sm">
                  {exam
                    ? t('Le corrigé est compris dans le fichier du sujet ci-dessus.')
                    : t('La correction est comprise dans le fichier de l\'énoncé ci-dessus.')}
                </p>
              ) : separateCorrection && currentCorrection ? (
                <div className="rounded-2xl border border-success/25 bg-surface p-2 sm:p-4">
                  <MediaDisplay
                    mediaItems={currentCorrection.mediaItems}
                    externalLinks={currentCorrection.externalLinks}
                    youtubeLinks={currentCorrection.youtubeLinks}
                    mediaUrls={currentCorrection.mediaUrls}
                    typeFile={currentCorrection.typeFile}
                    title={currentCorrection.title}
                    isDownloadable={currentCorrection.isDownloadable}
                    canAccess={canAccess}
                    onDownload={handleMediaDownload}
                  />
                </div>
              ) : (
                <div className="h-24 animate-pulse rounded-xl bg-muted" aria-label={t('Chargement de la correction')} />
              )}
            </div>
          </section>
        )}

        <div className="lg:col-start-1">
          <DocumentDescription description={exercise.description} />
        </div>

        <div className="lg:hidden">
          <AuthorCard id={exercise.id} author={{ id: exercise.teacherId, name: exercise.teacherName, avatar: exercise.teacherAvatar }} />
        </div>
      </article>

      <div className="mt-16">
        <SimilarDocuments
          kind="exercise"
          variant={exam ? 'exam' : 'exercise'}
          discipline={exercise.discipline}
          excludeId={exercise.id}
        />
      </div>

      <InvitationCodeModal
        isOpen={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        onSubmit={handleCodeSubmit}
        contentTitle={exercise.title}
      />
      <ReportModal
        open={reportOpen}
        onOpenChange={setReportOpen}
        contentType="exercise"
        contentId={exercise.id}
        contentTitle={exercise.title}
      />
    </div>
  );
};

export default ExerciseDetail;
