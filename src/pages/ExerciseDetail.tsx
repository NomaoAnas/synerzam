import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { CheckCircle2, FileQuestion, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InvitationCodeModal } from '@/components/modals/InvitationCodeModal';
import { ReportModal } from '@/components/modals/ReportModal';
import { MediaDisplay } from '@/components/MediaDisplay';
import { DocumentHeader } from '@/components/detail/DocumentHeader';
import { DocumentActions, DocumentInfo } from '@/components/detail/DocumentPanels';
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
import type { ExerciseStatistics } from '@/types';

/** Fiche d'un exercice ou d'un sujet d'examen : même document, vocabulaire adapté. */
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

  const examRows =
    exam && exercise.exam
      ? [
          { label: 'Épreuve', value: getExamType(exercise.exam.type).label },
          { label: 'Année', value: <span className="font-numeric">{exercise.exam.year}</span> },
          ...(exercise.exam.session ? [{ label: 'Session', value: exercise.exam.session }] : []),
          ...(exercise.exam.track ? [{ label: 'Section', value: exercise.exam.track }] : []),
        ]
      : [];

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
    if (ok) {
      incrementDownloadCount(exercise.id);
      setStatistics((current) => (current ? { ...current, downloadCount: current.downloadCount + 1 } : current));
    }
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
    <div className="page-container py-6 md:py-8">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="min-w-0">
          <DocumentHeader
            sectionTo={sectionTo}
            sectionLabel={exam ? 'Sujets' : 'Exercices'}
            title={exercise.title}
            discipline={exercise.discipline}
            fileType={exercise.typeFile}
            publishedAt={exercise.publishedAt || exercise.createdAt}
            isPrivate={isPrivate}
            isPersonal={isPersonal}
            hasCorrection={exercise.hasCorrection}
            examLabel={exam ? examLabel(exercise.exam, true) : undefined}
            authorId={exercise.teacherId}
            authorName={exercise.teacherName}
            authorAvatar={exercise.teacherAvatar}
            views={statistics?.viewsCount}
            downloads={statistics?.downloadCount}
            likes={statistics?.likeCount}
            actions={
              <DocumentActions
                canAccess={canAccess}
                isPrivate={isPrivate}
                isDownloadable={exercise.isDownloadable}
                isLiked={isLiked}
                onUnlock={() => setCodeModalOpen(true)}
                onDownload={handleDownload}
                onLike={handleLike}
                onShare={isPersonal ? undefined : () => shareCurrentPage(exercise.title, exercise.description)}
                onReport={isPersonal ? undefined : () => setReportOpen(true)}
              />
            }
          />

          <section className="mt-7" aria-labelledby="enonce">
            <h2 id="enonce" className="sr-only">
              {exam ? 'Sujet' : 'Énoncé'}
            </h2>
            <div className="rounded-xl bg-surface p-3 sm:p-5">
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

          {/* Correction : dans le même fichier, ou dans un document à part */}
          {exercise.hasCorrection && canAccess && (
            <section className="mt-10" aria-labelledby="correction">
              <h2 id="correction" className="flex items-center gap-2 text-lg">
                <CheckCircle2 className="h-5 w-5 text-success" aria-hidden />
                {correctionWord}
              </h2>
              <div className="mt-4">
                {exercise.correctionIncluded ? (
                  <p className="rounded-lg border border-success/25 bg-success/5 p-4 text-sm">
                    {exam
                      ? 'Le corrigé est compris dans le fichier du sujet ci-dessus.'
                      : "La correction est comprise dans le fichier de l'énoncé ci-dessus."}
                  </p>
                ) : separateCorrection && currentCorrection ? (
                  <div className="rounded-xl bg-surface p-3 sm:p-5">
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
                  <p className="rounded-lg border border-border bg-surface p-4 text-sm text-muted-foreground">
                    Chargement {exam ? 'du corrigé' : 'de la correction'}…
                  </p>
                )}
              </div>
            </section>
          )}

          {exercise.description && (
            <section className="mt-10 max-w-3xl" aria-labelledby="description-document">
              <h2 id="description-document" className="text-lg">
                Description
              </h2>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-foreground/85">
                {exercise.description}
              </p>
            </section>
          )}

          {canAccess && (
            <p className="mt-8 text-sm text-muted-foreground">
              Le document ne s'affiche pas ?{' '}
              <button onClick={() => openDocument(exercise)} className="link-underline">
                Ouvrez-le dans un nouvel onglet
              </button>
              .
            </p>
          )}
        </div>

        <aside className="space-y-10">
          <DocumentInfo
            sectionTo={sectionTo}
            discipline={exercise.discipline}
            fileType={exercise.typeFile}
            publishedAt={exercise.publishedAt || exercise.createdAt}
            updatedAt={exercise.updatedAt}
            isDownloadable={exercise.isDownloadable}
            isPrivate={isPrivate}
            isPersonal={isPersonal}
            extraRows={examRows}
          >
            {exercise.hasCorrection ? (
              <p className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                <span>
                  <span className="font-semibold text-success">{correctionWord} disponible</span>
                  <span className="block text-xs text-muted-foreground">
                    {exercise.correctionIncluded
                      ? exam
                        ? 'Compris dans le fichier du sujet.'
                        : "Comprise dans le fichier de l'énoncé."
                      : 'Fourni dans un document séparé.'}
                  </span>
                </span>
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {exam ? "Ce sujet n'a pas encore de corrigé." : "Cet exercice n'a pas de correction."}
              </p>
            )}
          </DocumentInfo>
          <SimilarDocuments
            kind="exercise"
            variant={exam ? 'exam' : 'exercise'}
            discipline={exercise.discipline}
            excludeId={exercise.id}
          />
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
