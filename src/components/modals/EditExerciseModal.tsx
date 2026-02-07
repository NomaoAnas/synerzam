import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { useExerciseStore } from '@/store/exerciseStore';
import { Exercise } from '@/types';
import { toast } from 'sonner';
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
  const [visibility, setVisibility] = useState<'public' | 'private'>(exercise.visibility);
  const [invitationCode, setInvitationCode] = useState(exercise.invitationCode || '');
  const [isDownloadable, setIsDownloadable] = useState(exercise.isDownloadable);
  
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
      setExistingFiles(exercise.mediaItems || []);
      setExistingLinks(exercise.externalLinks || []);
      setNewFiles([]);
      setNewLink('');
    }
  }, [open, exercise]);

  // Générer automatiquement un code d'accès si la visibilité passe à privé
  const handleVisibilityChange = (value: 'public' | 'private') => {
    setVisibility(value);
    if (value === 'private' && !invitationCode) {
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
      };

      await updateExercise(exercise.id, updates);
      toast.success('Exercice modifié avec succès');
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
          <DialogTitle>Modifier l'exercice</DialogTitle>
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

          {/* Visibility */}
          <div className="space-y-2">
            <Label>Visibilité *</Label>
            <RadioGroup value={visibility} onValueChange={handleVisibilityChange}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="public" id="public" />
                <Label htmlFor="public" className="font-normal cursor-pointer">
                  Public - Visible par tous
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="private" id="private" />
                <Label htmlFor="private" className="font-normal cursor-pointer">
                  Privé - Accessible uniquement avec un code
                </Label>
              </div>
            </RadioGroup>
            
            {/* Afficher le code d'invitation si privé */}
            {visibility === 'private' && invitationCode && (
              <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <Label className="text-sm font-semibold text-yellow-800">Code d'invitation</Label>
                <div className="flex items-center gap-2 mt-2">
                  <Input
                    value={invitationCode}
                    readOnly
                    className="bg-white font-mono text-lg font-bold tracking-wider"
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
                <p className="text-xs text-yellow-700 mt-2">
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
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-500" />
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
                onChange={(e) => handleAddFiles(e.target.files)}
                className="flex-1"
              />
            </div>
            {newFiles.length > 0 && (
              <div className="space-y-2 mt-2">
                {newFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-green-50 rounded">
                    <div className="flex items-center gap-2">
                      <Upload className="w-4 h-4 text-green-600" />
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
                  <div key={index} className="flex items-center justify-between p-2 bg-blue-50 rounded">
                    <div className="flex items-center gap-2">
                      <LinkIcon className="w-4 h-4 text-blue-600" />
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
            <Button type="submit" disabled={loading} className="bg-violet-600 hover:bg-violet-700">
              {loading ? 'Modification...' : 'Modifier'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
