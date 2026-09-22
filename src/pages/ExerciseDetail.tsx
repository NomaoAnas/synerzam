import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, FileQuestion, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { DocumentHeader } from '@/components/detail/DocumentHeader';
import { DocumentAbout, DocumentActions, type DocumentFact } from '@/components/detail/DocumentPanels';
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
import type { ExerciseStatistics } from '@/types';

/**
 * Fiche d'un exercice ou d'un sujet, sur une seule colonne : l'en-tête et le
 * geste attendu, l'énoncé en grand, la correction juste dessous, quelques
 * repères, puis de quoi continuer à s'entraîner.
 */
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

  // La correction d'un exercice personnel se lit en tant qu'auteur : c'est la
  // seule requête que les règles acceptent dans ce cas.
  const correctionOwner = exercise?.visibility === 'personal' ? exercise.teacherId : undefined;
  useEffect(() => {
    if (exercise?.hasCorrection && !exercise.correctionIncluded && id) {
      fetchCorrectionByExerciseId(id, correctionOwner);
    }
  }, [exercise?.hasCorrection, exercise?.correctionIncluded, id, correctionOwner, fetchCorrectionByExerciseId]);

  useEffect(() => {
    if (!exercise || !id || viewed) return;
    trackView('exercise', id, exercise.title, user?.id, user ? `${user.firstName} ${user.lastName}` : undefined);
    // L'auteur qui relit son document, ou un document personnel, n'ajoute pas de vue.
    if (user?.id !== exercise.teacherId && exercise.visibility !== 'personal') viewSyncService.queueView(id, 'exercise');
    setViewed(true);
  }, [exercise, id, viewed, user]);

  // Le store garde la dernière fiche ouverte : on attend celle demandée.
  if ((loading && !exercise) || (exercise && exercise.id !== id)) return <DetailSkeleton />;

  if (!exercise) {
    return (
      <div className="page-container py-20">
        <EmptyState
          icon={FileQuestion}
          title="Ce document est introuvable"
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

  const exam = isExam(exercise);
  const sectionTo = exam ? '/exams' : '/exercises';
  const correctionWord = exam ? 'Corrigé' : 'Correction';
  const isPrivate = exercise.visibility === 'private';
  const isPersonal = exercise.visibility === 'personal';
  const isOwner = user?.id === exercise.teacherId;
  const canAccess = !isPrivate || unlocked || isOwner;
  const isLiked = Boolean(user && statistics?.likedBy?.includes(user.id));
  const separateCorrection = exercise.hasCorrection && !exercise.correctionIncluded;
  const subject = getDiscipline(exercise.discipline);

  const facts: DocumentFact[] = [
    {
      label: 'Matière',
      value: (
        <Link to={`${sectionTo}?discipline=${subject.value}`} className="hover:text-primary hover:underline">
          {subject.label}
        </Link>
      ),
    },
    ...(exam && exercise.exam
      ? [
          { label: 'Épreuve', value: getExamType(exercise.exam.type).label },
          { label: 'Année', value: <span className="font-numeric">{exercise.exam.year}</span> },
          ...(exercise.exam.session ? [{ label: 'Session', value: exercise.exam.session }] : []),
          ...(exercise.exam.track ? [{ label: 'Section', value: exercise.exam.track }] : []),
        ]
      : []),
    { label: 'Format', value: getFileType(exercise.typeFile).label },
  ];

  const handleCodeSubmit = (code: string) => {
    if (code === exercise.invitationCode) {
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
    if (!exercise.isDownloadable) {
      toast.error("L'auteur n'autorise pas le téléchargement de ce document");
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
      toast.error('Connectez-vous pour ajouter ce document à vos favoris');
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

  return (
    <div className="page-container py-6 md:py-10">
      <article className="mx-auto max-w-5xl">
        <DocumentHeader
          sectionTo={sectionTo}
          sectionLabel={exam ? 'Sujets' : 'Exercices'}
          title={exercise.title}
          discipline={exercise.discipline}
          publishedAt={exercise.publishedAt || exercise.createdAt}
          isPrivate={isPrivate}
          isPersonal={isPersonal}
          hasCorrection={exercise.hasCorrection}
          badge={exam ? examLabel(exercise.exam, true) : undefined}
          badgeKind="exam"
          authorId={exercise.teacherId}
          authorName={exercise.teacherName}
          authorAvatar={exercise.teacherAvatar}
          views={statistics?.viewsCount}
          actions={
            <DocumentActions
              canAccess={canAccess}
              isPrivate={isPrivate}
              isDownloadable={exercise.isDownloadable}
              isLiked={isLiked}
              likes={statistics?.likeCount}
              onUnlock={() => setCodeModalOpen(true)}
              onDownload={handleDownload}
              onLike={handleLike}
              onShare={isPersonal ? undefined : () => shareCurrentPage(exercise.title, exercise.description)}
              onOpen={canAccess ? () => openDocument(exercise) : undefined}
              onReport={isPersonal ? undefined : () => setReportOpen(true)}
            />
          }
        />

        {/* L'énoncé, posé sur un fond gris comme sur une table */}
        <section className="mt-8" aria-label={exam ? 'Sujet' : 'Énoncé'}>
          <div className="rounded-2xl border border-border bg-surface p-2 sm:p-4">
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
                icon={Lock}
                title="Document réservé"
                description="Ce document n'est accessible qu'avec le code communiqué par son auteur."
                action={<Button onClick={() => setCodeModalOpen(true)}>Saisir le code d'accès</Button>}
                className="border-none bg-transparent"
              />
            )}
          </div>
        </section>

        {/* La correction, juste sous l'énoncé : dans le même fichier, ou à part */}
        {exercise.hasCorrection && canAccess && (
          <section className="mt-10" aria-labelledby="correction">
            <h2 id="correction" className="flex items-center gap-2 text-lg">
              <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
              {correctionWord}
            </h2>
            <div className="mt-4">
              {exercise.correctionIncluded ? (
                <p className="rounded-xl border border-success/25 bg-success/5 p-4 text-sm">
                  {exam
                    ? 'Le corrigé est compris dans le fichier du sujet ci-dessus.'
                    : "La correction est comprise dans le fichier de l'énoncé ci-dessus."}
                </p>
              ) : separateCorrection && currentCorrection ? (
                <div className="rounded-2xl border border-success/25 bg-surface p-2 sm:p-4">
                  <MediaDisplay
                    mediaItems={currentCorrection.mediaItems}
                    externalLinks={currentCorrection.externalLinks}
                    youtubeLinks={currentCorrection.youtubeLinks}
                    mediaUrls={currentCorrection.mediaUrls}
                    isDownloadable={currentCorrection.isDownloadable}
                    canAccess={canAccess}
                    onDownload={handleMediaDownload}
                  />
                </div>
              ) : (
                <div className="h-24 animate-pulse rounded-xl bg-muted" aria-label="Chargement de la correction" />
              )}
            </div>
          </section>
        )}

        <div className="mt-12">
          <DocumentAbout description={exercise.description} facts={facts} />
        </div>

        <div className="mt-16">
          <SimilarDocuments
            kind="exercise"
            variant={exam ? 'exam' : 'exercise'}
            discipline={exercise.discipline}
            excludeId={exercise.id}
          />
        </div>
      </article>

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
