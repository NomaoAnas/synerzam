import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, FileQuestion, FileEdit } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { DocumentHeader } from '@/components/detail/DocumentHeader';
import { DocumentSidebar } from '@/components/detail/DocumentSidebar';
import { DetailSkeleton } from '@/components/detail/DetailSkeleton';
import { EmptyState } from '@/components/common/EmptyState';
import { useExerciseStore } from '@/store/exerciseStore';
import { useAuthStore } from '@/store/authStore';
import { statisticsService } from '@/services/statisticsService';
import { trackView } from '@/services/viewService';
import { viewSyncService } from '@/services/viewSyncService';
import { openDocument, downloadDocument, shareCurrentPage } from '@/lib/documentActions';
import type { ExerciseStatistics } from '@/types';

const ExerciseDetail = () => {
  const { id } = useParams();
  const { user } = useAuthStore();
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
  const [viewed, setViewed] = useState(false);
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

  useEffect(() => {
    if (!exercise || !id || viewed) return;
    trackView('exercise', id, exercise.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
    viewSyncService.queueView(id, 'exercise');
    setViewed(true);
  }, [exercise, id, viewed, user]);

  if (loading && !exercise) return <DetailSkeleton />;

  if (!exercise) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={FileQuestion}
          title="Cet exercice est introuvable"
          description="Il a peut-être été retiré par son auteur, ou l'adresse est incorrecte."
          action={
            <Button asChild>
              <Link to="/exercises">Retour aux exercices</Link>
            </Button>
          }
        />
      </div>
    );
  }

  const isPrivate = exercise.visibility === 'private';
  const isOwner = user?.id === exercise.teacherId;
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
    if (code === exercise.invitationCode) {
      setUnlocked(true);
      setCodeModalOpen(false);
      toast.success('Accès autorisé');
    } else {
      toast.error('Code incorrect');
    }
  };

  const handleDownload = () =>
    requireAccess(async () => {
      if (!exercise.isDownloadable) {
        toast.error("L'auteur n'autorise pas le téléchargement de ce document");
        return;
      }
      const ok = await downloadDocument(exercise, exercise.title);
      if (ok) {
        incrementDownloadCount(exercise.id);
        setStatistics((current) =>
          current ? { ...current, downloadCount: current.downloadCount + 1 } : current,
        );
      }
    });

  const handleMediaDownload = (url: string, name: string) => {
    incrementDownloadCount(exercise.id);
    downloadDocument({ directUrl: url }, name);
  };

  const handleLike = async () => {
    if (!user) {
      toast.error('Connectez-vous pour ajouter cet exercice à vos favoris');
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
      toast.error('La mise à jour a échoué');
    }
  };

  const separateCorrection = exercise.hasCorrection && !exercise.correctionIncluded;

  return (
    <div className="page-container py-10 md:py-14">
      <DocumentHeader
        backTo="/exercises"
        backLabel="Tous les exercices"
        title={exercise.title}
        description={exercise.description}
        discipline={exercise.discipline}
        fileType={exercise.typeFile}
        publishedAt={exercise.publishedAt || exercise.createdAt}
        isPrivate={isPrivate}
        hasCorrection={exercise.hasCorrection}
        authorId={exercise.teacherId}
        authorName={exercise.teacherName}
        authorAvatar={exercise.teacherAvatar}
        views={statistics?.viewsCount}
        downloads={statistics?.downloadCount}
        likes={statistics?.likeCount}
      />

      <div className="mt-10 grid gap-10 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-8">
          <section>
            <h2 className="mb-5 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Énoncé
            </h2>
            {canAccess ? (
              <MediaDisplay
                mediaItems={exercise.mediaItems}
                externalLinks={exercise.externalLinks}
                youtubeLinks={exercise.youtubeLinks}
                mediaUrls={exercise.mediaUrls}
                isDownloadable={exercise.isDownloadable}
                canAccess={canAccess}
                onDownload={handleMediaDownload}
              />
            ) : (
              <EmptyState
                icon={FileEdit}
                title="Contenu réservé"
                description="Cet exercice n'est accessible qu'avec le code communiqué par son auteur."
                action={<Button onClick={() => setCodeModalOpen(true)}>Saisir le code d'accès</Button>}
              />
            )}
          </section>

          {/* Correction : dans le même fichier, ou dans un document à part */}
          {exercise.hasCorrection && canAccess && (
            <section>
              <h2 className="mb-5 font-sans text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                Correction
              </h2>

              {exercise.correctionIncluded ? (
                <p className="flex items-start gap-3 rounded-lg border border-success/25 bg-success/5 p-4 text-sm text-foreground">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  La correction est comprise dans le fichier de l'énoncé ci-dessus.
                </p>
              ) : separateCorrection && currentCorrection ? (
                <MediaDisplay
                  mediaItems={currentCorrection.mediaItems}
                  externalLinks={currentCorrection.externalLinks}
                  youtubeLinks={currentCorrection.youtubeLinks}
                  mediaUrls={currentCorrection.mediaUrls}
                  isDownloadable={currentCorrection.isDownloadable}
                  canAccess={canAccess}
                  onDownload={handleMediaDownload}
                />
              ) : (
                <p className="rounded-lg border border-border bg-surface p-4 text-sm text-muted-foreground">
                  Chargement de la correction…
                </p>
              )}
            </section>
          )}
        </div>

        <aside className="lg:col-span-4">
          <DocumentSidebar
            discipline={exercise.discipline}
            fileType={exercise.typeFile}
            publishedAt={exercise.publishedAt || exercise.createdAt}
            updatedAt={exercise.updatedAt}
            isDownloadable={exercise.isDownloadable}
            isPrivate={isPrivate}
            canAccess={canAccess}
            isLiked={isLiked}
            onDownload={handleDownload}
            onOpen={() => requireAccess(() => openDocument(exercise))}
            onLike={handleLike}
            onShare={() => shareCurrentPage(exercise.title, exercise.description)}
            onReport={() => setReportOpen(true)}
          >
            {exercise.hasCorrection && (
              <div className="rounded-lg border border-success/25 bg-success/5 p-4">
                <p className="flex items-center gap-2 text-sm font-medium text-success">
                  <CheckCircle2 className="h-4 w-4" aria-hidden />
                  Correction disponible
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {exercise.correctionIncluded
                    ? "Comprise dans le fichier de l'énoncé."
                    : 'Fournie dans un document séparé.'}
                </p>
              </div>
            )}
          </DocumentSidebar>
        </aside>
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
