import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '../store/authStore';
import { useCourseStore } from '../store/courseStore';
import { appwriteService, UploadProgress } from '../services/appwrite';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { Progress } from '../components/ui/progress';
import { Alert, AlertDescription } from '../components/ui/alert';
import { toast } from 'sonner';
import { ArrowLeft, Upload, X, FileVideo, FileText, Image as ImageIcon, Loader2 } from 'lucide-react';
import { Discipline, FileType } from '../types';

const courseSchema = z.object({
  title: z.string().min(3, 'Le titre doit contenir au moins 3 caractères'),
  description: z.string().min(10, 'La description doit contenir au moins 10 caractères'),
  discipline: z.string().min(1, 'Sélectionnez une discipline'),
  typeFile: z.string().min(1, 'Sélectionnez un type de fichier'),
  visibility: z.enum(['public', 'private']),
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
  { value: 'video', label: 'Vidéo' },
  { value: 'pdf', label: 'PDF' },
  { value: 'document', label: 'Document' },
  { value: 'image', label: 'Image' },
  { value: 'audio', label: 'Audio' },
  { value: 'link', label: 'Lien externe' },
];

export default function PublishCourse() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { createCourse } = useCourseStore();
  
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mainImage, setMainImage] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<{ [key: number]: number }>({});
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CourseFormData>({
    resolver: zodResolver(courseSchema),
    defaultValues: {
      visibility: 'public',
      isDownloadable: true,
    },
  });

  const visibility = watch('visibility');

  const handleMediaFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files);
      setMediaFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleMainImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setMainImage(e.target.files[0]);
    }
  };

  const removeMediaFile = (index: number) => {
    setMediaFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const removeMainImage = () => {
    setMainImage(null);
  };

  const generateInvitationCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setValue('invitationCode', code);
  };

  const onSubmit = async (data: CourseFormData) => {
    if (!user) {
      toast.error('Vous devez être connecté');
      return;
    }

    if (mediaFiles.length === 0) {
      toast.error('Veuillez ajouter au moins un fichier média');
      return;
    }

    setIsSubmitting(true);

    try {
      // Upload media files
      setIsUploading(true);
      const uploadedMediaUrls: string[] = [];
      
      for (let i = 0; i < mediaFiles.length; i++) {
        const file = mediaFiles[i];
        const result = await appwriteService.uploadFile(file, (progress) => {
          setUploadProgress((prev) => ({
            ...prev,
            [i]: Math.round((progress.chunksUploaded / progress.chunksTotal) * 100),
          }));
        });
        uploadedMediaUrls.push(result.fileUrl);
      }

      // Upload main image if provided
      let mainImageUrl: string | undefined;
      if (mainImage) {
        const result = await appwriteService.uploadFile(mainImage);
        mainImageUrl = result.fileUrl;
      }

      setIsUploading(false);

      // Create course in Firebase
      const courseData = {
        title: data.title,
        description: data.description,
        visibility: data.visibility,
        discipline: data.discipline as Discipline,
        typeFile: data.typeFile as FileType,
        mediaUrls: uploadedMediaUrls,
        isDownloadable: data.isDownloadable,
        mainImageUrl,
        invitationCode: data.visibility === 'private' ? data.invitationCode : undefined,
      };

      const courseId = await createCourse(
        courseData,
        user.id,
        `${user.firstName} ${user.lastName}`,
        user.avatar
      );

      toast.success('Cours publié avec succès!');
      navigate('/dashboard');
    } catch (error) {
      console.error('Error publishing course:', error);
      toast.error('Erreur lors de la publication du cours');
    } finally {
      setIsSubmitting(false);
      setIsUploading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <Button
        variant="ghost"
        onClick={() => navigate('/dashboard')}
        className="mb-6"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Retour au tableau de bord
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Publier un cours</CardTitle>
          <CardDescription>
            Partagez votre contenu éducatif avec vos étudiants
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Titre du cours *</Label>
              <Input
                id="title"
                {...register('title')}
                placeholder="Ex: Introduction à l'algèbre"
              />
              {errors.title && (
                <p className="text-sm text-destructive">{errors.title.message}</p>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                {...register('description')}
                placeholder="Décrivez le contenu de votre cours..."
                rows={4}
              />
              {errors.description && (
                <p className="text-sm text-destructive">{errors.description.message}</p>
              )}
            </div>

            {/* Discipline and File Type */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="discipline">Discipline *</Label>
                <Select onValueChange={(value) => setValue('discipline', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner une discipline" />
                  </SelectTrigger>
                  <SelectContent>
                    {disciplines.map((discipline) => (
                      <SelectItem key={discipline.value} value={discipline.value}>
                        {discipline.label}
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
                <Select onValueChange={(value) => setValue('typeFile', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un type" />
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

            {/* Media Files */}
            <div className="space-y-2">
              <Label>Fichiers média *</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <Input
                  type="file"
                  id="mediaFiles"
                  multiple
                  onChange={handleMediaFilesChange}
                  className="hidden"
                  accept="video/*,application/pdf,image/*,audio/*,.doc,.docx,.ppt,.pptx"
                />
                <label htmlFor="mediaFiles" className="cursor-pointer">
                  <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Cliquez pour ajouter des fichiers
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, Vidéo, Image, Audio, Documents
                  </p>
                </label>
              </div>

              {mediaFiles.length > 0 && (
                <div className="space-y-2 mt-4">
                  {mediaFiles.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-2">
                        {file.type.startsWith('video/') && <FileVideo className="h-4 w-4" />}
                        {file.type.startsWith('image/') && <ImageIcon className="h-4 w-4" />}
                        {file.type === 'application/pdf' && <FileText className="h-4 w-4" />}
                        <span className="text-sm">{file.name}</span>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeMediaFile(index)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {isUploading && Object.keys(uploadProgress).length > 0 && (
                <div className="space-y-2 mt-4">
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

            {/* Main Image */}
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
                    <p className="text-sm text-muted-foreground">
                      Ajouter une image de couverture
                    </p>
                  </label>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-sm">{mainImage.name}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeMainImage}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Visibility */}
            <div className="space-y-4">
              <Label>Visibilité</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={visibility === 'private'}
                  onCheckedChange={(checked) =>
                    setValue('visibility', checked ? 'private' : 'public')
                  }
                />
                <Label className="font-normal">
                  {visibility === 'private' ? 'Privé' : 'Public'}
                </Label>
              </div>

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
                    <Button
                      type="button"
                      variant="outline"
                      onClick={generateInvitationCode}
                    >
                      Générer
                    </Button>
                  </div>
                  <Alert>
                    <AlertDescription>
                      Ce code sera nécessaire pour accéder à ce cours privé
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </div>

            {/* Downloadable */}
            <div className="flex items-center space-x-2">
              <Switch
                checked={watch('isDownloadable')}
                onCheckedChange={(checked) => setValue('isDownloadable', checked)}
              />
              <Label className="font-normal">
                Autoriser le téléchargement
              </Label>
            </div>

            {/* Submit Button */}
            <div className="flex gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/dashboard')}
                className="flex-1"
              >
                Annuler
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || isUploading}
                className="flex-1"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Publication...
                  </>
                ) : (
                  'Publier le cours'
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
