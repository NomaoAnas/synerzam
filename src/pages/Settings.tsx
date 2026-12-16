import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  UserX,
  Trash2,
  AlertTriangle,
  Loader2,
  Upload,
  Camera,
  Image as ImageIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from 'firebase/auth';
import { doc, deleteDoc, collection, query, where, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/services/firebase';
import { appwriteService } from '@/services/appwrite';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ThemeToggle } from '@/components/common/ThemeToggle';

import { t } from '@/i18n';
const Settings = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { teacherCourses, teacherBooks, fetchTeacherCourses } = useCourseStore();
  // Les ouvrages vivent dans la collection des cours : ils partent avec eux.
  const courses = [...teacherCourses, ...teacherBooks];
  const { teacherExercises: exercises, fetchTeacherExercises } = useExerciseStore();

  // La suppression du compte doit viser tous les documents de l'utilisateur,
  // pas seulement ceux qu'une autre page aurait déjà chargés.
  useEffect(() => {
    if (!user?.id) return;
    fetchTeacherCourses(user.id);
    fetchTeacherExercises(user.id);
  }, [user?.id, fetchTeacherCourses, fetchTeacherExercises]);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [isGoogleUser, setIsGoogleUser] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  useEffect(() => {
    // Détecter le type de connexion
    const currentUser = auth.currentUser;
    if (currentUser && currentUser.providerData[0]) {
      setIsGoogleUser(currentUser.providerData[0].providerId === 'google.com');
    }
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !user) return;

    const file = e.target.files[0];
    
    if (!file.type.startsWith('image/')) {
      toast.error(t('Veuillez sélectionner une image'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('L\'image ne doit pas dépasser 5MB'));
      return;
    }

    setUploadingAvatar(true);
    try {
      const result = await appwriteService.uploadFile(file);
      
      await updateDoc(doc(db, 'users', user.id), {
        avatar: result.fileUrl
      });

      useAuthStore.setState({
        user: { ...user, avatar: result.fileUrl }
      });

      toast.success(t('Photo de profil mise à jour !'));
    } catch (error) {
      console.error('Erreur upload avatar:', error);
      toast.error(t('Erreur lors de la mise à jour de la photo'));
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !user) return;

    const file = e.target.files[0];
    
    if (!file.type.startsWith('image/')) {
      toast.error(t('Veuillez sélectionner une image'));
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error(t('L\'image ne doit pas dépasser 10MB'));
      return;
    }

    setUploadingBanner(true);
    try {
      const result = await appwriteService.uploadFile(file);
      
      await updateDoc(doc(db, 'users', user.id), {
        bannerImage: result.fileUrl
      });

      useAuthStore.setState({
        user: { ...user, bannerImage: result.fileUrl }
      });

      toast.success(t('Image de bannière mise à jour !'));
    } catch (error) {
      console.error('Erreur upload banner:', error);
      toast.error(t('Erreur lors de la mise à jour de la bannière'));
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== 'SUPPRIMER') {
      toast.error(t('Veuillez saisir "SUPPRIMER" pour confirmer'));
      return;
    }

    setDeleting(true);

    try {
      const userId = user?.id;
      if (!userId) {
        throw new Error('Utilisateur non trouvé');
      }

      const currentUser = auth.currentUser;
      if (!currentUser) {
        throw new Error('Utilisateur non authentifié');
      }

      // Vérifier le type de provider
      const providerId = currentUser.providerData[0]?.providerId;
      console.log('Provider ID:', providerId);

      // Réauthentifier selon le type de connexion
      console.log('Réauthentification...');
      if (providerId === 'google.com') {
        // Réauthentification avec Google
        const googleProvider = new GoogleAuthProvider();
        await reauthenticateWithPopup(currentUser, googleProvider);
      } else if (providerId === 'password') {
        // Réauthentification avec email/password
        if (!password.trim()) {
          toast.error(t('Veuillez saisir votre mot de passe'));
          setDeleting(false);
          return;
        }
        if (!currentUser.email) {
          throw new Error('Email non trouvé');
        }
        const credential = EmailAuthProvider.credential(
          currentUser.email,
          password
        );
        await reauthenticateWithCredential(currentUser, credential);
      } else {
        throw new Error('Type de connexion non supporté');
      }
      console.log('Réauthentification réussie');

      // 1. Supprimer tous les cours de l'utilisateur
      console.log('Suppression des cours...');
      for (const course of courses) {
        if (course.teacherId === userId) {
          await deleteDoc(doc(db, 'courses', course.id));
        }
      }

      // 2. Supprimer tous les exercices de l'utilisateur
      console.log('Suppression des exercices...');
      for (const exercise of exercises) {
        if (exercise.teacherId === userId) {
          await deleteDoc(doc(db, 'exercises', exercise.id));
          
          // Supprimer la correction si elle existe
          if (exercise.correctionId) {
            await deleteDoc(doc(db, 'exercise_corrections', exercise.correctionId));
          }
        }
      }

      // 3. Supprimer le document utilisateur
      console.log('Suppression du profil utilisateur...');
      await deleteDoc(doc(db, 'users', userId));

      // 4. Supprimer le compte Firebase Auth
      console.log('Suppression du compte Firebase Auth...');
      if (currentUser) {
        await deleteUser(currentUser);
      }

      toast.success(t('Votre compte a été supprimé avec succès'));
      
      // Déconnexion et redirection
      logout();
      navigate('/');
    } catch (error: any) {
      console.error('Erreur lors de la suppression du compte:', error);
      
      if (error.code === 'auth/wrong-password') {
        toast.error(t('Mot de passe incorrect. Veuillez réessayer.'));
      } else if (error.code === 'auth/invalid-credential') {
        toast.error(t('Identifiants invalides. Vérifiez votre mot de passe.'));
      } else if (error.code === 'auth/requires-recent-login') {
        toast.error(t('Pour des raisons de sécurité, veuillez vous reconnecter puis réessayer'));
        logout();
        navigate('/login');
      } else if (error.code === 'auth/too-many-requests') {
        toast.error(t('Trop de tentatives. Veuillez réessayer plus tard'));
      } else {
        toast.error(t('Erreur: {{value}}', { value: t(error.message || 'Une erreur est survenue lors de la suppression du compte') }));
      }
    } finally {
      setDeleting(false);
      setShowConfirmDialog(false);
      setConfirmText('');
      setPassword('');
    }
  };

  if (!user) {
    return (
      <PageWrapper>
        <div className="text-center py-20">
          <p>{t('Vous devez être connecté pour accéder aux paramètres.')}</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper withWhiteContainer>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">{t('Paramètres')}</h1>
          <p className="text-muted-foreground">
            {t('Gérez votre compte et vos préférences')}
          </p>
        </div>

        {/* Apparence : réglages d'affichage propres à cet appareil */}
        <Card>
          <CardHeader>
            <CardTitle>{t('Apparence')}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {t('Choisissez le thème du site. Ce réglage est enregistré sur cet appareil.')}
            </p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <Label className="block">{t('Thème')}</Label>
                <p className="mt-1 text-xs text-muted-foreground">{t('Clair ou sombre')}</p>
              </div>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>

        {/* Informations du compte */}
        <Card>
          <CardHeader>
            <CardTitle>{t('Informations du compte')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Photo de profil */}
            <div>
              <Label className="mb-3 block">{t('Photo de profil')}</Label>
              <div className="flex items-center gap-4">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={user.avatar} alt={user.firstName} />
                  <AvatarFallback className="text-2xl text-primary-foreground">
                    {user.firstName[0]}{user.lastName[0]}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <Input
                    type="file"
                    id="avatar-upload"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                    disabled={uploadingAvatar}
                  />
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('avatar-upload')?.click()}
                    disabled={uploadingAvatar}
                    className="w-full sm:w-auto"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {t('Upload...')}
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 mr-2" />
                        {t('Changer la photo')}
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    {t('JPG, PNG ou GIF (max. 5MB)')}
                  </p>
                </div>
              </div>
            </div>

            {/* Image de bannière */}
            <div>
              <Label className="mb-3 block">{t('Image de bannière')}</Label>
              <div className="space-y-3">
                <div className="relative h-32 rounded-lg overflow-hidden border-2 border-dashed border-border">
                  {user.bannerImage ? (
                    <img
                      src={user.bannerImage}
                      alt={t('Bannière')}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-accent flex items-center justify-center">
                      <ImageIcon className="h-8 w-8 text-muted-foreground/50" />
                    </div>
                  )}
                </div>
                <div>
                  <Input
                    type="file"
                    id="banner-upload"
                    accept="image/*"
                    onChange={handleBannerUpload}
                    className="hidden"
                    disabled={uploadingBanner}
                  />
                  <Button
                    variant="outline"
                    onClick={() => document.getElementById('banner-upload')?.click()}
                    disabled={uploadingBanner}
                    className="w-full sm:w-auto"
                  >
                    {uploadingBanner ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        {t('Upload...')}
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        {user.bannerImage ? t('Changer la bannière') : t('Ajouter une bannière')}
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    {t('JPG, PNG ou GIF (max. 10MB) - Recommandé: 1200x300px')}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>{t('Prénom')}</Label>
                  <Input value={user.firstName} disabled />
                </div>
                <div>
                  <Label>{t('Nom')}</Label>
                  <Input value={user.lastName} disabled />
                </div>
              </div>
              <div>
                <Label>{t('Email')}</Label>
                <Input value={user.email} disabled />
              </div>
              <div>
                <Label>{t('Statut')}</Label>
                <Input
                  value={
                    t(({ teacher: 'Enseignant', enseignant: 'Enseignant', student: 'Étudiant', etudiant: 'Étudiant', pupil: 'Élève', eleve: 'Élève' } as Record<string, string>)[user.role] ?? 'Membre')
                  }
                  disabled
                />
              </div>
            </div>
          </CardContent>
        </Card>

       

        {/* Zone de danger */}
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              {t('Zone de danger')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">{t('Supprimer mon compte')}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t('Cette action est irréversible. Toutes vos données seront définitivement supprimées :')}
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 mb-4 ml-4">
                <li>{t('• Votre profil utilisateur')}</li>
                <li>{t('• Tous vos cours publiés')}</li>
                <li>{t('• Tous vos exercices et corrections')}</li>
              </ul>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteDialog(true)}
                className="gap-2"
              >
                <UserX className="h-4 w-4" />
                {t('Supprimer mon compte')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Premier dialog d'avertissement */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              {t('Êtes-vous absolument sûr ?')}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                {t('Cette action est')}{' '}<strong>{t('irréversible')}</strong>{' '}{t('et supprimera définitivement :')}
              </p>
              <ul className="list-disc ml-6 space-y-1">
                <li>{t('Votre compte utilisateur')}</li>
                <li><strong>{courses.filter((c) => c.teacherId === user.id).length}</strong>{' '}{t('cours et ouvrages')}</li>
                <li><strong>{exercises.filter((e) => e.teacherId === user.id).length}</strong>{' '}{t('exercices')}</li>
              </ul>
              <p className="text-destructive font-medium mt-4">
                {t('Vous ne pourrez pas récupérer ces données !')}
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('Annuler')}</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                setShowDeleteDialog(false);
                setShowConfirmDialog(true);
              }}
            >
              {t('Je comprends, continuer')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Second dialog de confirmation avec saisie */}
      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              {t('Confirmation finale')}
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p>
                {t('Pour confirmer la suppression, veuillez saisir')}{' '}
                <strong className="text-foreground">{t('SUPPRIMER')}</strong>
                {!isGoogleUser && t(' et votre mot de passe')} :
              </p>
              <div className="space-y-2">
                <Label htmlFor="confirm-text">{t('Saisir SUPPRIMER')}</Label>
                <Input
                  id="confirm-text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder={t('SUPPRIMER')}
                  className="font-mono"
                  autoComplete="off"
                />
              </div>
              {!isGoogleUser && (
                <div className="space-y-2">
                  <Label htmlFor="password">{t('Mot de passe actuel')}</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('Votre mot de passe')}
                    autoComplete="current-password"
                  />
                </div>
              )}
              {isGoogleUser && (
                <div className="bg-accent border border-border rounded-lg p-3">
                  <p className="text-sm text-primary">
                    {t('ℹ️ Vous serez invité à vous reconnecter avec Google pour confirmer la suppression.')}
                  </p>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                {t('⚠️ Cette action supprimera immédiatement et définitivement votre compte et toutes vos données associées.')}
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('Annuler')}</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={confirmText !== 'SUPPRIMER' || (!isGoogleUser && !password.trim()) || deleting}
              className="gap-2"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {t('Suppression...')}
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  {t('Supprimer définitivement')}
                </>
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageWrapper>
  );
};

export default Settings;
