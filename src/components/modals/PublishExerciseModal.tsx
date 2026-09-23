import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '@/store/authStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { appwriteService } from '@/services/appwrite';
import { createPdfThumbnail } from '@/lib/thumbnails';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import { Upload, X, FileVideo, FileText, Image as ImageIcon, Loader2, ChevronLeft, ChevronRight, Link as LinkIcon, Youtube } from 'lucide-react';
import { ContentVisibility, Discipline, ExamType, FileType, MediaItem } from '@/types';
import { VISIBILITY_OPTIONS, correctionVisibilityFor } from '@/lib/visibility';
import { EXAM_SESSIONS, EXAM_TYPES, examYears } from '@/lib/exams';
import { usePublishDraft } from '@/hooks/usePublishDraft';
import { clearDraft } from '@/lib/publishDraft';
import { useNavigate } from 'react-router-dom';
import { usePersonalQuota } from '@/hooks/useMembership';
import { QuotaHint } from '@/components/membership/QuotaBar';

const exerciseSchema = z.object({
  title: z.string().min(3, 'Le titre doit contenir au moins 3 caractères'),
  description: z.string().optional(),
  discipline: z.string().min(1, 'Sélectionnez une discipline'),
  typeFile: z.string().min(1, 'Sélectionnez un type de fichier'),
  visibility: z.enum(['public', 'private', 'personal']),
  isDownloadable: z.boolean(),
  invitationCode: z.string().optional(),
  hasCorrection: z.boolean(),
  correctionTitle: z.string().optional(),
  correctionDescription: z.string().optional(),
});

type ExerciseFormData = z.infer<typeof exerciseSchema>;

const disciplines: { value: Discipline; label: string }[] = [
  { value: 'mathematique', label: 'Mathématique' },
  { value: 'chimie', label: 'Chimie' },
  { value: 'physique', label: 'Physique' },
  { value: 'biologie', label: 'Biologie' },
  { value: 'histoire', label: 'Histoire' },
  { value: 'geographie', label: 'Géographie' },
  { value: 'francais', label: 'Français' },
  { value: 'anglais', label: 'Anglais' },
  { value: 'philosophie', label: 'Philosophie' },
  { value: 'informatique', label: 'Informatique' },
  { value: 'autre', label: 'Autre' },
];

const fileTypes: { value: FileType; label: string }[] = [
  { value: 'pdf', label: 'PDF' },
  { value: 'document', label: 'Document' },
  { value: 'image', label: 'Image' },
  { value: 'audio', label: 'Audio' },
  { value: 'link', label: 'Lien externe' },
];

interface PublishExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  /** « exam » pour publier un sujet d'examen (Bac, concours…). */
  kind?: 'exercise' | 'exam';
  /** Diffusion proposée à l'ouverture : « personal » depuis Ma bibliothèque. */
  defaultVisibility?: ContentVisibility;
}

export function PublishExerciseModal({
  open,
  onOpenChange,
  onSuccess,
  kind = 'exercise',
  defaultVisibility,
}: PublishExerciseModalProps) {
  const { user } = useAuthStore();
  const { createExercise, createCorrection } = useExerciseStore();
  const navigate = useNavigate();
  const quota = usePersonalQuota();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [exerciseFiles, setExerciseFiles] = useState<File[]>([]);
  const [correctionFiles, setCorrectionFiles] = useState<File[]>([]);
  const [externalLinks, setExternalLinks] = useState<string[]>([]);
  const [youtubeLinks, setYoutubeLinks] = useState<string[]>([]);
  const [correctionExternalLinks, setCorrectionExternalLinks] = useState<string[]>([]);
  const [correctionYoutubeLinks, setCorrectionYoutubeLinks] = useState<string[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [correctionLinkInput, setCorrectionLinkInput] = useState('');
  const [correctionYoutubeInput, setCorrectionYoutubeInput] = useState('');
  const [uploadProgress, setUploadProgress] = useState<{ [key: number]: number }>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sujet d'examen : l'épreuve et sa session
  const isExamMode = kind === 'exam';
  const [examType, setExamType] = useState<ExamType | ''>('');
  const [examYear, setExamYear] = useState('');
  const [examSession, setExamSession] = useState('none');
  const [examTrack, setExamTrack] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ExerciseFormData>({
    resolver: zodResolver(exerciseSchema),
    defaultValues: {
      visibility: 'public',
      isDownloadable: true,
      hasCorrection: false,
    },
  });

  const visibility = watch('visibility');
  const invitationCode = watch('invitationCode');
  const hasCorrection = watch('hasCorrection');
  const title = watch('title');
  const description = watch('description');
  const discipline = watch('discipline');
  const typeFile = watch('typeFile');

  // Générer automatiquement un code d'invitation quand on passe en mode privé
  useEffect(() => {
    if (visibility === 'private' && !invitationCode) {
      generateInvitationCode();
      toast.info('Code d\'invitation généré automatiquement');
    }
  }, [visibility]);

  const generateInvitationCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setValue('invitationCode', code);
  };

  const resetForm = () => {
    setCurrentStep(1);
    setExerciseFiles([]);
    setCorrectionFiles([]);
    setExternalLinks([]);
    setYoutubeLinks([]);
    setCorrectionExternalLinks([]);
    setCorrectionYoutubeLinks([]);
    setLinkInput('');
    setYoutubeInput('');
    setCorrectionLinkInput('');
    setCorrectionYoutubeInput('');
    setUploadProgress({});
    setExamType('');
    setExamYear('');
    setExamSession('none');
    setExamTrack('');
    reset();
  };

  // Diffusion proposée à l'ouverture ; un brouillon restauré la remplace.
  useEffect(() => {
    if (open) setValue('visibility', defaultVisibility ?? 'public');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Brouillon : la saisie survit à une actualisation de la page.
  const draftFiles = useMemo(
    () => ({ exercise: exerciseFiles, correction: correctionFiles }),
    [exerciseFiles, correctionFiles],
  );
  usePublishDraft({
    kind,
    open,
    snapshot: {
      values: watch(),
      currentStep: Math.min(currentStep, hasCorrection ? 3 : 2),
      externalLinks,
      youtubeLinks,
      correctionExternalLinks,
      correctionYoutubeLinks,
      exam: { examType, examYear, examSession, examTrack },
    },
    files: draftFiles,
    hasContent: Boolean(
      title?.trim() ||
        description?.trim() ||
        exerciseFiles.length ||
        correctionFiles.length ||
        externalLinks.length ||
        youtubeLinks.length ||
        correctionExternalLinks.length ||
        correctionYoutubeLinks.length,
    ),
    onRestore: (saved, files) => {
      reset(saved.values);
      setCurrentStep(saved.currentStep);
      setExternalLinks(saved.externalLinks);
      setYoutubeLinks(saved.youtubeLinks);
      setCorrectionExternalLinks(saved.correctionExternalLinks);
      setCorrectionYoutubeLinks(saved.correctionYoutubeLinks);
      setExamType(saved.exam.examType);
      setExamYear(saved.exam.examYear);
      setExamSession(saved.exam.examSession);
      setExamTrack(saved.exam.examTrack);
      setExerciseFiles(files.exercise ?? []);
      setCorrectionFiles(files.correction ?? []);
    },
    onDiscard: resetForm,
  });

  const handleClose = () => {
    resetForm();
    clearDraft(kind);
    onOpenChange(false);
  };

  const handleExerciseFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setExerciseFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleCorrectionFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setCorrectionFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const removeExerciseFile = (index: number) => {
    setExerciseFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeCorrectionFile = (index: number) => {
    setCorrectionFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const extractYoutubeId = (url: string): string | null => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/,
      /youtube\.com\/embed\/([^&\s]+)/,
    ];
    
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const addExternalLink = () => {
    if (linkInput.trim()) {
      setExternalLinks((prev) => [...prev, linkInput.trim()]);
      setLinkInput('');
    }
  };

  const removeExternalLink = (index: number) => {
    setExternalLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const addYoutubeLink = () => {
    if (youtubeInput.trim()) {
      const videoId = extractYoutubeId(youtubeInput.trim());
      if (videoId) {
        // Stocker l'URL originale au lieu de l'URL embed
        setYoutubeLinks((prev) => [...prev, youtubeInput.trim()]);
        setYoutubeInput('');
      } else {
        toast.error('URL YouTube invalide');
      }
    }
  };

  const removeYoutubeLink = (index: number) => {
    setYoutubeLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const addCorrectionExternalLink = () => {
    if (correctionLinkInput.trim()) {
      setCorrectionExternalLinks((prev) => [...prev, correctionLinkInput.trim()]);
      setCorrectionLinkInput('');
    }
  };

  const removeCorrectionExternalLink = (index: number) => {
    setCorrectionExternalLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const addCorrectionYoutubeLink = () => {
    if (correctionYoutubeInput.trim()) {
      const videoId = extractYoutubeId(correctionYoutubeInput.trim());
      if (videoId) {
        // Stocker l'URL originale au lieu de l'URL embed
        setCorrectionYoutubeLinks((prev) => [...prev, correctionYoutubeInput.trim()]);
        setCorrectionYoutubeInput('');
      } else {
        toast.error('URL YouTube invalide');
      }
    }
  };

  const removeCorrectionYoutubeLink = (index: number) => {
    setCorrectionYoutubeLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const canGoToStep2 = () => {
    return title && discipline && typeFile && (!isExamMode || (examType && examYear));
  };

  const canGoToStep3 = () => {
    return exerciseFiles.length > 0 || externalLinks.length > 0 || youtubeLinks.length > 0;
  };

  const canGoToStep4 = () => {
    return !hasCorrection || correctionFiles.length > 0 || correctionExternalLinks.length > 0 || correctionYoutubeLinks.length > 0;
  };

  const onSubmit = async (data: ExerciseFormData) => {
    if (!user) {
      toast.error('Vous devez être connecté');
      return;
    }

    if (exerciseFiles.length === 0 && externalLinks.length === 0 && youtubeLinks.length === 0) {
      toast.error('Veuillez ajouter au moins un fichier, lien ou vidéo pour l\'exercice');
      return;
    }

    if (data.hasCorrection && correctionFiles.length === 0 && correctionExternalLinks.length === 0 && correctionYoutubeLinks.length === 0) {
      toast.error('Veuillez ajouter au moins un fichier, lien ou vidéo pour la correction');
      return;
    }

    // La bibliothèque personnelle a une limite ; publier n'en a pas.
    if (data.visibility === 'personal' && !quota.canAdd) {
      toast.error(`Votre bibliothèque personnelle est pleine (${quota.used} / ${quota.limit}).`, {
        action: { label: 'Voir les offres', onClick: () => navigate('/abonnement') },
      });
      return;
    }

    setIsSubmitting(true);

    try {
      setIsUploading(true);
      const uploadedExerciseUrls: string[] = [];
      const exerciseMediaItems: MediaItem[] = [];
      
      for (let i = 0; i < exerciseFiles.length; i++) {
        const file = exerciseFiles[i];
        const result = await appwriteService.uploadFile(file, (progress) => {
          setUploadProgress((prev) => ({
            ...prev,
            [i]: Math.round((progress.chunksUploaded / progress.chunksTotal) * 100),
          }));
        });
        uploadedExerciseUrls.push(result.fileUrl);
        exerciseMediaItems.push({
          id: `upload_${Date.now()}_${i}`,
          sourceType: 'upload',
          url: result.fileUrl,
          name: file.name,
          type: data.typeFile as FileType,
        });
      }

      externalLinks.forEach((link, i) => {
        exerciseMediaItems.push({
          id: `link_${Date.now()}_${i}`,
          sourceType: 'external_link',
          url: link,
          name: `Lien externe ${i + 1}`,
          type: 'link',
        });
      });

      youtubeLinks.forEach((link, i) => {
        exerciseMediaItems.push({
          id: `youtube_${Date.now()}_${i}`,
          sourceType: 'youtube',
          url: link,
          name: `Vidéo YouTube ${i + 1}`,
          type: 'video',
        });
      });

      // La première page de l'énoncé sert de vignette, rendue depuis le fichier local.

      let mainImageUrl: string | undefined;

      const pdf = exerciseFiles.find((file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));

      if (pdf) {

        try {

          mainImageUrl = await createPdfThumbnail(pdf, data.title);

        } catch (error) {

          // Une vignette manquante ne doit jamais bloquer la publication.

          console.warn('Vignette non générée', error);

        }

      }


      const exerciseData = {
        title: data.title,
        description: data.description || '',
        visibility: data.visibility,
        discipline: data.discipline as Discipline,
        typeFile: data.typeFile as FileType,
        mediaUrls: uploadedExerciseUrls,
        mediaItems: exerciseMediaItems,
        externalLinks,
        youtubeLinks,
        isDownloadable: data.isDownloadable,
        mainImageUrl,
        ...(isExamMode && examType
          ? {
              docType: 'exam' as const,
              exam: {
                type: examType,
                year: Number(examYear),
                ...(examSession !== 'none' ? { session: examSession } : {}),
                ...(examTrack.trim() ? { track: examTrack.trim() } : {}),
              },
            }
          : {}),
        invitationCode: data.visibility === 'private' ? data.invitationCode : undefined,
      };

      const exerciseId = await createExercise(
        exerciseData,
        user.id,
        `${user.firstName} ${user.lastName}`,
        user.avatar
      );

      if (data.hasCorrection && (correctionFiles.length > 0 || correctionExternalLinks.length > 0 || correctionYoutubeLinks.length > 0)) {
        const uploadedCorrectionUrls: string[] = [];
        const correctionMediaItems: MediaItem[] = [];
        
        for (let i = 0; i < correctionFiles.length; i++) {
          const file = correctionFiles[i];
          const result = await appwriteService.uploadFile(file, (progress) => {
            setUploadProgress((prev) => ({
              ...prev,
              [exerciseFiles.length + i]: Math.round((progress.chunksUploaded / progress.chunksTotal) * 100),
            }));
          });
          uploadedCorrectionUrls.push(result.fileUrl);
          correctionMediaItems.push({
            id: `correction_upload_${Date.now()}_${i}`,
            sourceType: 'upload',
            url: result.fileUrl,
            name: file.name,
            type: data.typeFile as FileType,
          });
        }

        correctionExternalLinks.forEach((link, i) => {
          correctionMediaItems.push({
            id: `correction_link_${Date.now()}_${i}`,
            sourceType: 'external_link',
            url: link,
            name: `Lien externe ${i + 1}`,
            type: 'link',
          });
        });

        correctionYoutubeLinks.forEach((link, i) => {
          correctionMediaItems.push({
            id: `correction_youtube_${Date.now()}_${i}`,
            sourceType: 'youtube',
            url: link,
            name: `Vidéo YouTube ${i + 1}`,
            type: 'video',
          });
        });

        const correctionData = {
          title: data.correctionTitle || `${isExamMode ? 'Corrigé' : 'Correction'} - ${data.title}`,
          description: data.correctionDescription || (isExamMode ? 'Corrigé du sujet' : "Correction de l'exercice"),
          visibility: correctionVisibilityFor(data.visibility),
          discipline: data.discipline as Discipline,
          typeFile: data.typeFile as FileType,
          mediaUrls: uploadedCorrectionUrls,
          mediaItems: correctionMediaItems,
          externalLinks: correctionExternalLinks,
          youtubeLinks: correctionYoutubeLinks,
          isDownloadable: true,
        };

        await createCorrection(exerciseId, correctionData, user.id);
      }

      setIsUploading(false);
      toast.success(isExamMode ? 'Sujet publié' : 'Exercice publié');
      handleClose();
      onSuccess?.();
    } catch (error) {
      console.error('Error publishing exercise:', error);
      toast.error(isExamMode ? 'La publication du sujet a échoué' : "La publication de l'exercice a échoué");
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  // Entrée dans un champ ou clic sur « Suivant » : on n'envoie qu'à la dernière étape.
  const onFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const lastStep = hasCorrection ? 3 : 2;
    if (currentStep < lastStep) {
      event.preventDefault();
      const canAdvance = currentStep === 1 ? canGoToStep2() : canGoToStep3();
      if (canAdvance) setCurrentStep(currentStep + 1);
      return;
    }
    return handleSubmit(onSubmit)(event);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{isExamMode ? 'Publier un sujet' : 'Publier un exercice'}</DialogTitle>
          <DialogDescription>
            Étape {currentStep} sur {hasCorrection ? 4 : 3}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onFormSubmit} className="space-y-6">
          {/* Étape 1: Informations de base */}
          {currentStep === 1 && (
            <div className="space-y-4">
              {isExamMode && (
                <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="examType">Épreuve *</Label>
                    <Select value={examType} onValueChange={(value) => setExamType(value as ExamType)}>
                      <SelectTrigger id="examType">
                        <SelectValue placeholder="Bac, concours…" />
                      </SelectTrigger>
                      <SelectContent>
                        {EXAM_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="examYear">Année *</Label>
                    <Select value={examYear} onValueChange={setExamYear}>
                      <SelectTrigger id="examYear">
                        <SelectValue placeholder="Année de l'épreuve" />
                      </SelectTrigger>
                      <SelectContent>
                        {examYears().map((year) => (
                          <SelectItem key={year} value={String(year)}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="examSession">Session</Label>
                    <Select value={examSession} onValueChange={setExamSession}>
                      <SelectTrigger id="examSession">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Non précisée</SelectItem>
                        {EXAM_SESSIONS.map((session) => (
                          <SelectItem key={session} value={session}>
                            {session}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="examTrack">Section ou série</Label>
                    <Input
                      id="examTrack"
                      value={examTrack}
                      onChange={(event) => setExamTrack(event.target.value)}
                      placeholder="Ex : Sciences expérimentales"
                    />
                  </div>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="title">{isExamMode ? 'Titre du sujet *' : "Titre de l'exercice *"}</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder={isExamMode ? 'Ex : Bac 2024 – Mathématiques, section Sciences expérimentales' : 'Ex : Équations du second degré'}
                />
                {errors.title && (
                  <p className="text-sm text-destructive">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description (optionnel)</Label>
                <Textarea
                  id="description"
                  {...register('description')}
                  placeholder="Décrivez le contenu de votre exercice..."
                  rows={4}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="discipline">Discipline *</Label>
                  <Select onValueChange={(value) => setValue('discipline', value)} value={discipline}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      {disciplines.map((d) => (
                        <SelectItem key={d.value} value={d.value}>
                          {d.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.discipline && (
                    <p className="text-sm text-destructive">{errors.discipline.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="typeFile">Type de fichier *</Label>
                  <Select onValueChange={(value) => setValue('typeFile', value)} value={typeFile}>
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner" />
                    </SelectTrigger>
                    <SelectContent>
                      {fileTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.typeFile && (
                    <p className="text-sm text-destructive">{errors.typeFile.message}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  checked={hasCorrection}
                  onCheckedChange={(checked) => setValue('hasCorrection', checked)}
                />
                <Label className="font-normal">{isExamMode ? 'Ajouter le corrigé' : 'Ajouter une correction'}</Label>
              </div>
            </div>
          )}

          {/* Étape 2: Fichiers et médias de l'exercice */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-lg font-semibold">Ajoutez vos médias pour l'exercice</Label>
                <p className="text-sm text-muted-foreground">
                  Fichiers, liens externes ou vidéos YouTube
                </p>
              </div>

              {/* Fichiers uploadés */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Fichiers locaux
                </Label>
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <Input
                    type="file"
                    id="exerciseFiles"
                    multiple
                    onChange={handleExerciseFilesChange}
                    className="hidden"
                    accept="application/pdf,image/*,audio/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.txt"
                  />
                  <label htmlFor="exerciseFiles" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Cliquez pour ajouter des fichiers
                    </p>
                  </label>
                </div>

                {exerciseFiles.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {exerciseFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                        <div className="flex items-center gap-2">
                          {file.type.startsWith('video/') && <FileVideo className="h-4 w-4" />}
                          {file.type.startsWith('image/') && <ImageIcon className="h-4 w-4" />}
                          {file.type === 'application/pdf' && <FileText className="h-4 w-4" />}
                          <span className="text-sm">{file.name}</span>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeExerciseFile(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Liens externes */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <LinkIcon className="h-4 w-4" />
                  Liens externes
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={linkInput}
                    onChange={(e) => setLinkInput(e.target.value)}
                    placeholder="https://..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addExternalLink())}
                  />
                  <Button type="button" onClick={addExternalLink} size="sm">
                    Ajouter
                  </Button>
                </div>

                {externalLinks.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {externalLinks.map((link, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-accent dark:bg-accent">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <LinkIcon className="h-4 w-4 flex-shrink-0 text-primary" />
                          <span className="text-sm truncate">{link}</span>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeExternalLink(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Vidéos YouTube */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Youtube className="h-4 w-4" />
                  Vidéos YouTube
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={youtubeInput}
                    onChange={(e) => setYoutubeInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addYoutubeLink())}
                  />
                  <Button type="button" onClick={addYoutubeLink} size="sm">
                    Ajouter
                  </Button>
                </div>

                {youtubeLinks.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {youtubeLinks.map((link, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between p-3 border rounded-lg bg-destructive/10 dark:bg-destructive/15">
                          <div className="flex items-center gap-2">
                            <Youtube className="h-4 w-4 text-destructive" />
                            <span className="text-sm">Vidéo YouTube {index + 1}</span>
                          </div>
                          <Button type="button" variant="ghost" size="sm" onClick={() => removeYoutubeLink(index)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="aspect-video rounded-lg overflow-hidden border">
                          <iframe
                            src={link}
                            className="w-full h-full"
                            allowFullScreen
                            title={`YouTube video ${index + 1}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(exerciseFiles.length > 0 || externalLinks.length > 0 || youtubeLinks.length > 0) && (
                <Alert>
                  <AlertDescription>
                    Total: {exerciseFiles.length + externalLinks.length + youtubeLinks.length} média(s) ajouté(s)
                  </AlertDescription>
                </Alert>
              )}

              {/* Paramètres de visibilité et téléchargement */}
              <div className="space-y-4 pt-6 border-t">
                <div className="space-y-4">
                  <Label>Diffusion</Label>
                  <div role="radiogroup" aria-label="Diffusion" className="grid gap-2">
                    {VISIBILITY_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${visibility === option.value ? 'border-primary bg-accent' : 'border-border hover:bg-surface'}`}
                      >
                        <input
                          type="radio"
                          name="visibility"
                          value={option.value}
                          checked={visibility === option.value}
                          onChange={() => setValue('visibility', option.value)}
                          className="mt-1 accent-primary"
                        />
                        <span>
                          <span className="block text-sm font-medium">{option.label}</span>
                          <span className="block text-xs text-muted-foreground">{option.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>

                  {visibility === 'personal' && <QuotaHint quota={quota} />}

                  {visibility === 'private' && (
                    <div className="space-y-2">
                      <Label htmlFor="invitationCode">Code d'invitation</Label>
                      <div className="flex gap-2">
                        <Input
                          id="invitationCode"
                          {...register('invitationCode')}
                          placeholder="Ex: ABC12345"
                          className="flex-1"
                        />
                        <Button type="button" variant="outline" onClick={generateInvitationCode}>
                          Générer
                        </Button>
                      </div>
                      <Alert>
                        <AlertDescription>
                          Ce code sera nécessaire pour accéder à cet exercice privé
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    checked={watch('isDownloadable')}
                    onCheckedChange={(checked) => setValue('isDownloadable', checked)}
                  />
                  <Label className="font-normal">Autoriser le téléchargement</Label>
                </div>
              </div>
            </div>
          )}

          {/* Étape 3: Upload en cours ou Correction */}
          {currentStep === 3 && !hasCorrection && (
            <div className="space-y-4">
              <div className="text-center py-8">
                <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
                <p className="text-lg font-medium mb-2">Publication en cours...</p>
                <p className="text-sm text-muted-foreground">Veuillez patienter pendant l'upload des fichiers</p>
              </div>

              {isUploading && Object.keys(uploadProgress).length > 0 && (
                <div className="space-y-2">
                  {Object.entries(uploadProgress).map(([index, progress]) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Fichier {parseInt(index) + 1}</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Étape 3: Fichiers de correction (si activée) */}
          {currentStep === 3 && hasCorrection && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-lg font-semibold">{isExamMode ? 'Corrigé du sujet' : "Correction de l'exercice"}</Label>
              </div>

              <div className="space-y-2">
                <Label htmlFor="correctionTitle">Titre de la correction</Label>
                <Input
                  id="correctionTitle"
                  {...register('correctionTitle')}
                  placeholder="Ex: Correction - Équations du second degré"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="correctionDescription">Description de la correction</Label>
                <Textarea
                  id="correctionDescription"
                  {...register('correctionDescription')}
                  placeholder="Décrivez la correction..."
                  rows={3}
                />
              </div>

              {/* Fichiers uploadés */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Fichiers locaux
                </Label>
                <div className="border-2 border-dashed rounded-lg p-6 text-center">
                  <Input
                    type="file"
                    id="correctionFiles"
                    multiple
                    onChange={handleCorrectionFilesChange}
                    className="hidden"
                    accept="application/pdf,image/*,audio/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.txt"
                  />
                  <label htmlFor="correctionFiles" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Cliquez pour ajouter des fichiers
                    </p>
                  </label>
                </div>

                {correctionFiles.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {correctionFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                        <div className="flex items-center gap-2">
                          {file.type.startsWith('video/') && <FileVideo className="h-4 w-4" />}
                          {file.type.startsWith('image/') && <ImageIcon className="h-4 w-4" />}
                          {file.type === 'application/pdf' && <FileText className="h-4 w-4" />}
                          <span className="text-sm">{file.name}</span>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeCorrectionFile(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Liens externes */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <LinkIcon className="h-4 w-4" />
                  Liens externes
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={correctionLinkInput}
                    onChange={(e) => setCorrectionLinkInput(e.target.value)}
                    placeholder="https://..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCorrectionExternalLink())}
                  />
                  <Button type="button" onClick={addCorrectionExternalLink} size="sm">
                    Ajouter
                  </Button>
                </div>

                {correctionExternalLinks.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {correctionExternalLinks.map((link, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-accent dark:bg-accent">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <LinkIcon className="h-4 w-4 flex-shrink-0 text-primary" />
                          <span className="text-sm truncate">{link}</span>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeCorrectionExternalLink(index)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Vidéos YouTube */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Youtube className="h-4 w-4" />
                  Vidéos YouTube
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={correctionYoutubeInput}
                    onChange={(e) => setCorrectionYoutubeInput(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCorrectionYoutubeLink())}
                  />
                  <Button type="button" onClick={addCorrectionYoutubeLink} size="sm">
                    Ajouter
                  </Button>
                </div>

                {correctionYoutubeLinks.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {correctionYoutubeLinks.map((link, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between p-3 border rounded-lg bg-destructive/10 dark:bg-destructive/15">
                          <div className="flex items-center gap-2">
                            <Youtube className="h-4 w-4 text-destructive" />
                            <span className="text-sm">Vidéo YouTube {index + 1}</span>
                          </div>
                          <Button type="button" variant="ghost" size="sm" onClick={() => removeCorrectionYoutubeLink(index)}>
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="aspect-video rounded-lg overflow-hidden border">
                          <iframe
                            src={link}
                            className="w-full h-full"
                            allowFullScreen
                            title={`Correction YouTube video ${index + 1}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(correctionFiles.length > 0 || correctionExternalLinks.length > 0 || correctionYoutubeLinks.length > 0) && (
                <Alert>
                  <AlertDescription>
                    Total: {correctionFiles.length + correctionExternalLinks.length + correctionYoutubeLinks.length} média(s) ajouté(s)
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          {/* Étape 4: Upload en cours (si correction activée) */}
          {currentStep === 4 && hasCorrection && (
            <div className="space-y-4">
              <div className="text-center py-8">
                <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
                <p className="text-lg font-medium mb-2">Publication en cours...</p>
                <p className="text-sm text-muted-foreground">Veuillez patienter pendant l'upload des fichiers</p>
              </div>

              {isUploading && Object.keys(uploadProgress).length > 0 && (
                <div className="space-y-2">
                  {Object.entries(uploadProgress).map(([index, progress]) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Fichier {parseInt(index) + 1}</span>
                        <span>{progress}%</span>
                      </div>
                      <Progress value={progress} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between pt-4 border-t">
            {currentStep > 1 && currentStep < (hasCorrection ? 4 : 3) && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setCurrentStep(currentStep - 1)}
                disabled={isSubmitting}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Précédent
              </Button>
            )}
            
            {currentStep < 2 ? (
              <Button
                key="suivant"
                type="button"
                onClick={(event) => {
                  // Sans cela, le bouton « Publier » qui prend sa place reçoit le clic.
                  event.preventDefault();
                  setCurrentStep(currentStep + 1);
                }}
                disabled={currentStep === 1 && !canGoToStep2()}
                className="ml-auto bg-primary hover:bg-primary/90"
              >
                Suivant
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : currentStep === 2 && !hasCorrection ? (
              <Button
                key="publier"
                type="submit"
                disabled={isSubmitting || isUploading || !canGoToStep3()}
                className="ml-auto bg-primary hover:bg-primary/90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Publication...
                  </>
                ) : (
                  'Publier l\'exercice'
                )}
              </Button>
            ) : currentStep === 2 && hasCorrection ? (
              <Button
                key="suivant-correction"
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  setCurrentStep(3);
                }}
                disabled={!canGoToStep3()}
                className="ml-auto bg-primary hover:bg-primary/90"
              >
                Suivant (Correction)
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : currentStep === 3 && hasCorrection ? (
              <Button
                key="publier-corrige"
                type="submit"
                disabled={isSubmitting || isUploading || !canGoToStep4()}
                className="ml-auto bg-primary hover:bg-primary/90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Publication...
                  </>
                ) : (
                  'Publier l\'exercice'
                )}
              </Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
