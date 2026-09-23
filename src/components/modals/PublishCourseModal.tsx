import { useState, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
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
import { ContentVisibility, Discipline, FileType, MediaItem } from '@/types';
import { VISIBILITY_OPTIONS } from '@/lib/visibility';
import { needsSharingRights } from '@/lib/books';
import { BookFields, EMPTY_BOOK, SharingRightsCheck, bookFromDraft, type BookDraft } from './BookFields';
import { usePublishDraft } from '@/hooks/usePublishDraft';
import { clearDraft } from '@/lib/publishDraft';
import { useNavigate } from 'react-router-dom';
import { usePersonalQuota } from '@/hooks/useMembership';
import { QuotaHint } from '@/components/membership/QuotaBar';

const courseSchema = z.object({
  title: z.string().min(3, 'Le titre doit contenir au moins 3 caractères'),
  description: z.string().optional(),
  discipline: z.string().min(1, 'Sélectionnez une discipline'),
  typeFile: z.string().min(1, 'Sélectionnez un type de fichier'),
  visibility: z.enum(['public', 'private', 'personal']),
  isDownloadable: z.boolean(),
  invitationCode: z.string().optional(),
});

type CourseFormData = z.infer<typeof courseSchema>;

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

interface PublishCourseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  /**
   * « book » : un ouvrage (livre, dictionnaire, mémoire, modèle…). Il est rangé
   * par défaut dans la bibliothèque personnelle ; le diffuser demande de
   * déclarer en avoir le droit.
   */
  kind?: 'course' | 'book';
  /** Diffusion proposée à l'ouverture : « personal » depuis Ma bibliothèque. */
  defaultVisibility?: ContentVisibility;
}

export function PublishCourseModal({
  open,
  onOpenChange,
  onSuccess,
  kind = 'course',
  defaultVisibility,
}: PublishCourseModalProps) {
  const isBookMode = kind === 'book';
  const { user } = useAuthStore();
  const { createCourse } = useCourseStore();
  const navigate = useNavigate();
  const quota = usePersonalQuota();
  
  const [currentStep, setCurrentStep] = useState(1);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [externalLinks, setExternalLinks] = useState<string[]>([]);
  const [youtubeLinks, setYoutubeLinks] = useState<string[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [youtubeInput, setYoutubeInput] = useState('');
  const [mainImage, setMainImage] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ [key: number]: number }>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [book, setBook] = useState<BookDraft>(EMPTY_BOOK);
  const [rightsConfirmed, setRightsConfirmed] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      visibility: isBookMode ? 'personal' : 'public',
      isDownloadable: true,
    },
  });

  const visibility = watch('visibility');
  const invitationCode = watch('invitationCode');
  const title = watch('title');
  const description = watch('description');
  const discipline = watch('discipline');
  const typeFile = watch('typeFile');
  const rightsNeeded = isBookMode && needsSharingRights('book', visibility);

  // Générer automatiquement un code d'invitation quand on passe en mode privé
  useEffect(() => {
    if (visibility === 'private' && !invitationCode) {
      generateInvitationCode();
      toast.info('Code d\'invitation généré automatiquement');
    }
  }, [visibility]);

  const resetForm = () => {
    setCurrentStep(1);
    setMediaFiles([]);
    setExternalLinks([]);
    setYoutubeLinks([]);
    setLinkInput('');
    setYoutubeInput('');
    setMainImage(null);
    setUploadProgress({});
    setBook(EMPTY_BOOK);
    setRightsConfirmed(false);
    reset();
  };

  // Diffusion proposée à l'ouverture ; un brouillon restauré la remplace.
  useEffect(() => {
    if (open) setValue('visibility', defaultVisibility ?? (isBookMode ? 'personal' : 'public'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Brouillon : la saisie survit à une actualisation de la page.
  const draftFiles = useMemo(() => ({ media: mediaFiles, cover: mainImage ? [mainImage] : [] }), [mediaFiles, mainImage]);
  usePublishDraft({
    kind,
    open,
    snapshot: {
      values: watch(),
      currentStep: Math.min(currentStep, 2),
      externalLinks,
      youtubeLinks,
      book,
      rightsConfirmed,
    },
    files: draftFiles,
    hasContent: Boolean(
      title?.trim() || description?.trim() || mediaFiles.length || externalLinks.length || youtubeLinks.length || mainImage,
    ),
    onRestore: (saved, files) => {
      reset(saved.values);
      setCurrentStep(saved.currentStep);
      setExternalLinks(saved.externalLinks);
      setYoutubeLinks(saved.youtubeLinks);
      setBook(saved.book);
      setRightsConfirmed(saved.rightsConfirmed);
      setMediaFiles(files.media ?? []);
      setMainImage(files.cover?.[0] ?? null);
    },
    onDiscard: resetForm,
  });

  const handleClose = () => {
    resetForm();
    clearDraft(kind);
    onOpenChange(false);
  };

  const handleMediaFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setMediaFiles((prev) => [...prev, ...newFiles]);
    }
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

  const handleMainImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setMainImage(e.target.files[0]);
    }
  };

  const removeMainImage = () => {
    setMainImage(null);
  };

  const removeMediaFile = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const generateInvitationCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setValue('invitationCode', code);
  };

  const canGoToStep2 = () => {
    return title && discipline && typeFile && (!isBookMode || book.type);
  };

  const canGoToStep3 = () => {
    return mediaFiles.length > 0 || externalLinks.length > 0 || youtubeLinks.length > 0;
  };

  const onSubmit = async (data: CourseFormData) => {
    if (!user) {
      toast.error('Vous devez être connecté');
      return;
    }

    if (mediaFiles.length === 0 && externalLinks.length === 0 && youtubeLinks.length === 0) {
      toast.error('Veuillez ajouter au moins un fichier, lien ou vidéo YouTube');
      return;
    }

    if (isBookMode && needsSharingRights('book', data.visibility) && !rightsConfirmed) {
      toast.error("Pour partager cet ouvrage, confirmez que vous en avez le droit");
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
      const uploadedMediaUrls: string[] = [];
      const mediaItems: MediaItem[] = [];
      
      // Upload files
      for (let i = 0; i < mediaFiles.length; i++) {
        const file = mediaFiles[i];
        const result = await appwriteService.uploadFile(file, (progress) => {
          setUploadProgress((prev) => ({
            ...prev,
            [i]: Math.round((progress.chunksUploaded / progress.chunksTotal) * 100),
          }));
        });
        uploadedMediaUrls.push(result.fileUrl);
        mediaItems.push({
          id: `upload_${Date.now()}_${i}`,
          sourceType: 'upload',
          url: result.fileUrl,
          name: file.name,
          type: data.typeFile as FileType,
        });
      }

      // Add external links
      externalLinks.forEach((link, i) => {
        mediaItems.push({
          id: `link_${Date.now()}_${i}`,
          sourceType: 'external_link',
          url: link,
          name: `Lien externe ${i + 1}`,
          type: 'link',
        });
      });

      // Add YouTube links
      youtubeLinks.forEach((link, i) => {
        mediaItems.push({
          id: `youtube_${Date.now()}_${i}`,
          sourceType: 'youtube',
          url: link,
          name: `Vidéo YouTube ${i + 1}`,
          type: 'video',
        });
      });

      let mainImageUrl: string | undefined;
      if (mainImage) {
        const result = await appwriteService.uploadFile(mainImage);
        mainImageUrl = result.fileUrl;
      } else {
        // Sans image fournie, la première page du PDF sert de vignette. Elle est
        // rendue depuis le fichier local : aucun téléchargement supplémentaire.
        const pdf = mediaFiles.find((file) => file.type === 'application/pdf' || /\.pdf$/i.test(file.name));
        if (pdf) {
          try {
            mainImageUrl = await createPdfThumbnail(pdf, data.title);
          } catch (error) {
            // Une vignette manquante ne doit jamais bloquer la publication.
            console.warn('Vignette non générée', error);
          }
        }
      }

      setIsUploading(false);

      const courseData = {
        title: data.title,
        description: data.description || '',
        visibility: data.visibility,
        discipline: data.discipline as Discipline,
        typeFile: data.typeFile as FileType,
        mediaUrls: uploadedMediaUrls,
        mediaItems,
        externalLinks,
        youtubeLinks,
        isDownloadable: data.isDownloadable,
        mainImageUrl,
        invitationCode: data.visibility === 'private' ? data.invitationCode : undefined,
        ...(isBookMode
          ? {
              docType: 'book' as const,
              book: bookFromDraft(book),
              rightsConfirmed: needsSharingRights('book', data.visibility) && rightsConfirmed,
            }
          : {}),
      };

      await createCourse(
        courseData,
        user.id,
        `${user.firstName} ${user.lastName}`,
        user.avatar
      );

      toast.success(
        data.visibility === 'personal'
          ? 'Rangé dans votre bibliothèque personnelle'
          : isBookMode
            ? 'Ouvrage partagé'
            : 'Cours publié avec succès !',
      );
      handleClose();
      onSuccess?.();
    } catch (error) {
      console.error('Error publishing course:', error);
      toast.error(isBookMode ? "Erreur lors de l'ajout de l'ouvrage" : 'Erreur lors de la publication du cours');
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  // Entrée dans un champ ou clic sur « Suivant » : on n'envoie qu'à la dernière étape.
  const onFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (currentStep < 2) {
      event.preventDefault();
      if (canGoToStep2()) setCurrentStep(2);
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
          <DialogTitle>{isBookMode ? 'Ajouter un ouvrage' : 'Publier un cours'}</DialogTitle>
          <DialogDescription>
            Étape {currentStep} sur 3
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onFormSubmit} className="space-y-6">
          {/* Étape 1: Informations de base */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">{isBookMode ? "Titre de l'ouvrage *" : 'Titre du cours *'}</Label>
                <Input
                  id="title"
                  {...register('title')}
                  placeholder={
                    isBookMode
                      ? 'Ex : Les Misérables, Dictionnaire bilingue, Lettre de motivation'
                      : "Ex: Introduction à l'algèbre"
                  }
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
                  placeholder={
                    isBookMode
                      ? 'Ce que contient cet ouvrage, à qui il peut servir…'
                      : 'Décrivez le contenu de votre cours...'
                  }
                  rows={4}
                />
                {errors.description && (
                  <p className="text-sm text-destructive">{errors.description.message}</p>
                )}
              </div>

              {isBookMode && <BookFields value={book} onChange={setBook} />}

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
            </div>
          )}

          {/* Étape 2: Fichiers et médias */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label className="text-lg font-semibold">Ajoutez vos médias</Label>
                <p className="text-sm text-muted-foreground">
                  Vous pouvez ajouter des fichiers, des liens externes ou des vidéos YouTube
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
                    id="mediaFiles"
                    multiple
                    onChange={handleMediaFilesChange}
                    className="hidden"
                    accept="application/pdf,image/*,audio/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.txt"
                  />
                  <label htmlFor="mediaFiles" className="cursor-pointer">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">
                      Cliquez pour ajouter des fichiers
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      PDF, images, audio, documents… Les vidéos se partagent par un lien YouTube.
                    </p>
                  </label>
                </div>

                {mediaFiles.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {mediaFiles.map((file, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg bg-muted/30">
                        <div className="flex items-center gap-2">
                          {file.type.startsWith('video/') && <FileVideo className="h-4 w-4" />}
                          {file.type.startsWith('image/') && <ImageIcon className="h-4 w-4" />}
                          {file.type === 'application/pdf' && <FileText className="h-4 w-4" />}
                          <span className="text-sm">{file.name}</span>
                        </div>
                        <Button type="button" variant="ghost" size="sm" onClick={() => removeMediaFile(index)}>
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
                    placeholder="https://drive.google.com/..."
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addExternalLink())}
                  />
                  <Button type="button" onClick={addExternalLink} size="sm">
                    Ajouter
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Google Drive, Dropbox, OneDrive, etc.
                </p>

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
                <p className="text-xs text-muted-foreground">
                  Formats acceptés: youtube.com/watch?v=... ou youtu.be/...
                </p>

                {youtubeLinks.length > 0 && (
                  <div className="space-y-2 mt-4">
                    {youtubeLinks.map((link, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex items-center justify-between p-3 border rounded-lg bg-destructive/10 dark:bg-destructive/15">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <Youtube className="h-4 w-4 flex-shrink-0 text-destructive" />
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

              {/* Image principale */}
              <div className="space-y-2">
                <Label>Image principale (optionnel)</Label>
                <div className="border-2 border-dashed rounded-lg p-4">
                  <Input
                    type="file"
                    id="mainImage"
                    onChange={handleMainImageChange}
                    className="hidden"
                    accept="image/*"
                  />
                  {!mainImage ? (
                    <label htmlFor="mainImage" className="cursor-pointer block text-center">
                      <ImageIcon className="h-6 w-6 mx-auto mb-1 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Ajouter une image de couverture</p>
                    </label>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-sm">{mainImage.name}</span>
                      <Button type="button" variant="ghost" size="sm" onClick={removeMainImage}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Indicateur du nombre total de médias */}
              {(mediaFiles.length > 0 || externalLinks.length > 0 || youtubeLinks.length > 0) && (
                <Alert>
                  <AlertDescription>
                    Total: {mediaFiles.length + externalLinks.length + youtubeLinks.length} média(s) ajouté(s)
                  </AlertDescription>
                </Alert>
              )}

              {/* Paramètres de visibilité et téléchargement */}
              <div className="space-y-4 pt-6 border-t">
                <div className="space-y-4">
                  <Label>Diffusion</Label>
                  <div role="radiogroup" aria-label="Diffusion" className="grid gap-2">
                    {(isBookMode
                      ? [...VISIBILITY_OPTIONS].sort(
                          (a, b) => Number(b.value === 'personal') - Number(a.value === 'personal'),
                        )
                      : VISIBILITY_OPTIONS
                    ).map((option) => (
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
                          Ce code sera nécessaire pour accéder à ce document
                        </AlertDescription>
                      </Alert>
                    </div>
                  )}
                </div>

                {rightsNeeded && <SharingRightsCheck checked={rightsConfirmed} onChange={setRightsConfirmed} />}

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

          {/* Étape 3: Upload en cours */}
          {currentStep === 3 && (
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
            {currentStep > 1 && currentStep < 3 && (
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
            ) : currentStep === 2 ? (
              <Button
                key="publier"
                type="submit"
                disabled={isSubmitting || isUploading || !canGoToStep3() || (rightsNeeded && !rightsConfirmed)}
                className="ml-auto bg-primary hover:bg-primary/90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Publication...
                  </>
                ) : (
                  isBookMode
                    ? visibility === 'personal'
                      ? 'Ranger dans ma bibliothèque'
                      : "Partager l'ouvrage"
                    : 'Publier le cours'
                )}
              </Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
