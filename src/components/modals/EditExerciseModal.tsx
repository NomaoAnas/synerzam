import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { useExerciseStore } from '@/store/exerciseStore';
import { ContentVisibility, Exercise, ExamType } from '@/types';
import { EXAM_SESSIONS, EXAM_TYPES, examYears, isExam } from '@/lib/exams';
import { VISIBILITY_OPTIONS } from '@/lib/visibility';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { usePersonalQuota } from '@/hooks/useMembership';
import { Plus, X, Upload, Link as LinkIcon, FileText } from 'lucide-react';

// Fonction pour générer un code d'accès aléatoire
const generateAccessCode = (): string => {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += characters.charAt(Math.floor(Math.random() * characters.length));
  }
  return code;
};

interface EditExerciseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  exercise: Exercise;
  onSuccess?: () => void;
}

export const EditExerciseModal = ({ open, onOpenChange, exercise, onSuccess }: EditExerciseModalProps) => {
  const { updateExercise } = useExerciseStore();
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState(exercise.title);
  const [description, setDescription] = useState(exercise.description || '');
  const [visibility, setVisibility] = useState<ContentVisibility>(exercise.visibility);
  const navigate = useNavigate();
  const quota = usePersonalQuota();
  const [invitationCode, setInvitationCode] = useState(exercise.invitationCode || '');
  const [isDownloadable, setIsDownloadable] = useState(exercise.isDownloadable);

  // Sujet d'examen : informations de l'épreuve, modifiables
  const examMode = isExam(exercise);
  const [examType, setExamType] = useState<ExamType | ''>(exercise.exam?.type ?? '');
  const [examYear, setExamYear] = useState(exercise.exam?.year ? String(exercise.exam.year) : '');
  const [examSession, setExamSession] = useState(exercise.exam?.session ?? 'none');
  const [examTrack, setExamTrack] = useState(exercise.exam?.track ?? '');

  // Files management
  const [existingFiles, setExistingFiles] = useState(exercise.mediaItems || []);
  const [newFiles, setNewFiles] = useState<File[]>([]);

  // External links
  const [existingLinks, setExistingLinks] = useState(exercise.externalLinks || []);
  const [newLink, setNewLink] = useState('');

  useEffect(() => {
    if (open) {
      setTitle(exercise.title);
      setDescription(exercise.description || '');
      setVisibility(exercise.visibility);
      setInvitationCode(exercise.invitationCode || '');
      setIsDownloadable(exercise.isDownloadable);
      setExamType(exercise.exam?.type ?? '');
      setExamYear(exercise.exam?.year ? String(exercise.exam.year) : '');
      setExamSession(exercise.exam?.session ?? 'none');
      setExamTrack(exercise.exam?.track ?? '');
      setExistingFiles(exercise.mediaItems || []);
      setExistingLinks(exercise.externalLinks || []);
      setNewFiles([]);
      setNewLink('');
    }
  }, [open, exercise]);

  // Générer automatiquement un code d'accès si la visibilité passe à privé
  const handleVisibilityChange = (value: string) => {
    const next = value as ContentVisibility;
    setVisibility(next);
    if (next === 'private' && !invitationCode) {
      const newCode = generateAccessCode();
      setInvitationCode(newCode);
      toast.info(`Code d'accès généré : ${newCode}`);
    }
  };

  const handleRemoveExistingFile = (index: number) => {
    const totalFiles = existingFiles.length + newFiles.length + existingLinks.length;
    const hasYoutubeLinks = exercise.youtubeLinks && exercise.youtubeLinks.length > 0;

    if (totalFiles <= 1 && !hasYoutubeLinks) {
      toast.error('Vous devez avoir au moins un fichier ou lien externe');
      return;
    }
    setExistingFiles(existingFiles.filter((_, i) => i !== index));
  };

  const handleRemoveNewFile = (index: number) => {
    const totalFiles = existingFiles.length + newFiles.length + existingLinks.length;
    const hasYoutubeLinks = exercise.youtubeLinks && exercise.youtubeLinks.length > 0;

    if (totalFiles <= 1 && !hasYoutubeLinks) {
      toast.error('Vous devez avoir au moins un fichier ou lien externe');
      return;
    }
    setNewFiles(newFiles.filter((_, i) => i !== index));
  };

  const handleRemoveExistingLink = (index: number) => {
    const totalFiles = existingFiles.length + newFiles.length + existingLinks.length;
    const hasYoutubeLinks = exercise.youtubeLinks && exercise.youtubeLinks.length > 0;

    if (totalFiles <= 1 && !hasYoutubeLinks) {
      toast.error('Vous devez avoir au moins un fichier ou lien externe');
      return;
    }
    setExistingLinks(existingLinks.filter((_, i) => i !== index));
  };

  const handleAddFiles = (files: FileList | null) => {
    if (files) {
      setNewFiles([...newFiles, ...Array.from(files)]);
    }
  };

  const handleAddLink = () => {
    if (newLink.trim()) {
      setExistingLinks([...existingLinks, newLink.trim()]);
      setNewLink('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast.error('Le titre est requis');
      return;
    }

    // Ranger un document de plus chez soi demande de la place.
    if (visibility === 'personal' && exercise.visibility !== 'personal' && !quota.canAdd) {
      toast.error(`Votre bibliothèque personnelle est pleine (${quota.used} / ${quota.limit}).`, {
        action: { label: 'Voir les offres', onClick: () => navigate('/abonnement') },
      });
      return;
    }

    setLoading(true);

    try {
      // Note: For simplicity, we're not uploading new files to storage here
      // In production, you'd upload newFiles to Firebase Storage first
      const updates: Partial<Exercise> = {
        title: title.trim(),
        description: description.trim(),
        visibility,
        invitationCode: visibility === 'private' ? invitationCode : undefined,
        isDownloadable,
        mediaItems: existingFiles,
        externalLinks: existingLinks,
        ...(examMode && examType && examYear
          ? {
              exam: {
                type: examType,
                year: Number(examYear),
                ...(examSession !== 'none' ? { session: examSession } : {}),
                ...(examTrack.trim() ? { track: examTrack.trim() } : {}),
              },
            }
          : {}),
      };

      await updateExercise(exercise.id, updates);
      toast.success(
        visibility === exercise.visibility
          ? examMode ? 'Sujet modifié' : 'Exercice modifié'
          : visibility === 'personal'
            ? 'Rangé dans votre bibliothèque personnelle'
            : visibility === 'private'
              ? 'Désormais accessible avec un code'
              : 'Publié dans la bibliothèque'
      );
      onOpenChange(false);
      onSuccess?.();
    } catch (error) {
      console.error('Error updating exercise:', error);
      toast.error('Erreur lors de la modification de l\'exercice');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{examMode ? 'Modifier le sujet' : "Modifier l'exercice"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre de l'exercice"
              required
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description de l'exercice..."
              rows={4}
            />
          </div>

          {examMode && (
            <div className="grid gap-4 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="examType">Épreuve</Label>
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
                <Label htmlFor="examYear">Année</Label>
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

          {/* Diffusion : publique, privée avec code, ou personnelle */}
          <div className="space-y-2">
            <Label>Diffusion *</Label>
            <RadioGroup value={visibility} onValueChange={handleVisibilityChange} className="gap-3">
              {VISIBILITY_OPTIONS.map((option) => (
                <div key={option.value} className="flex items-start space-x-2">
                  <RadioGroupItem value={option.value} id={`exercise-visibility-${option.value}`} className="mt-0.5" />
                  <Label htmlFor={`exercise-visibility-${option.value}`} className="cursor-pointer font-normal">
                    <span className="font-medium">{option.label}</span>
                    <span className="block text-sm text-muted-foreground">{option.description}</span>
                  </Label>
                </div>
              ))}
            </RadioGroup>

            {/* Afficher le code d'invitation si privé */}
            {visibility === 'private' && invitationCode && (
              <div className="mt-3 p-3 bg-warning/10 border border-warning/25 rounded-lg">
                <Label className="text-sm font-semibold text-warning">Code d'invitation</Label>
                <div className="flex items-center gap-2 mt-2">
                  <Input
                    value={invitationCode}
                    readOnly
                    className="bg-card font-mono text-lg font-bold tracking-wider"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(invitationCode);
                      toast.success('Code copié dans le presse-papier');
                    }}
                  >
                    Copier
                  </Button>
                </div>
                <p className="text-xs text-warning mt-2">
                  Partagez ce code avec les personnes qui doivent accéder à cet exercice
                </p>
              </div>
            )}
          </div>

          {/* Allow Download */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="isDownloadable"
              checked={isDownloadable}
              onCheckedChange={(checked) => setIsDownloadable(checked as boolean)}
            />
            <Label htmlFor="isDownloadable" className="font-normal cursor-pointer">
              Autoriser le téléchargement
            </Label>
          </div>

          {/* Existing Files */}
          {existingFiles.length > 0 && (
            <div className="space-y-2">
              <Label>Fichiers existants</Label>
              <div className="space-y-2">
                {existingFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted rounded">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm truncate">{file.name}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveExistingFile(index)}
                      disabled={existingFiles.length + newFiles.length + existingLinks.length <= 1}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Files */}
          <div className="space-y-2">
            <Label>Ajouter des fichiers</Label>
            <div className="flex items-center gap-2">
              <Input
                type="file"
                multiple
                accept="application/pdf,image/*,audio/*,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.odt,.odp,.txt"
                onChange={(e) => handleAddFiles(e.target.files)}
                className="flex-1"
              />
            </div>
            {newFiles.length > 0 && (
              <div className="space-y-2 mt-2">
                {newFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-success/10 rounded">
                    <div className="flex items-center gap-2">
                      <Upload className="w-4 h-4 text-success" />
                      <span className="text-sm truncate">{file.name}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveNewFile(index)}
                      disabled={existingFiles.length + newFiles.length + existingLinks.length <= 1}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* External Links */}
          <div className="space-y-2">
            <Label>Liens externes</Label>
            <div className="flex gap-2">
              <Input
                value={newLink}
                onChange={(e) => setNewLink(e.target.value)}
                placeholder="https://..."
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddLink();
                  }
                }}
              />
              <Button type="button" onClick={handleAddLink} disabled={!newLink.trim()}>
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            {existingLinks.length > 0 && (
              <div className="space-y-2 mt-2">
                {existingLinks.map((link, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-accent rounded">
                    <div className="flex items-center gap-2">
                      <LinkIcon className="w-4 h-4 text-primary" />
                      <span className="text-sm truncate">{link}</span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRemoveExistingLink(index)}
                      disabled={existingFiles.length + newFiles.length + existingLinks.length <= 1}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading} className="bg-primary hover:bg-primary/90">
              {loading ? 'Modification...' : 'Modifier'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
