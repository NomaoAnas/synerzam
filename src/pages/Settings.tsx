import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { useTestStore } from '@/store/testStore';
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

const Settings = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { courses } = useCourseStore();
  const { exercises } = useExerciseStore();
  const { tests } = useTestStore();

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
      toast.error('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error('L\'image ne doit pas dépasser 5MB');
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

      toast.success('Photo de profil mise à jour !');
    } catch (error) {
      console.error('Erreur upload avatar:', error);
      toast.error('Erreur lors de la mise à jour de la photo');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0] || !user) return;

    const file = e.target.files[0];
    
    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('L\'image ne doit pas dépasser 10MB');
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

      toast.success('Image de bannière mise à jour !');
    } catch (error) {
      console.error('Erreur upload banner:', error);
      toast.error('Erreur lors de la mise à jour de la bannière');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== 'SUPPRIMER') {
      toast.error('Veuillez saisir "SUPPRIMER" pour confirmer');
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
          toast.error('Veuillez saisir votre mot de passe');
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
            await deleteDoc(doc(db, 'corrections', exercise.correctionId));
          }
        }
      }

      // 3. Supprimer tous les tests de l'utilisateur
      console.log('Suppression des tests...');
      for (const test of tests) {
        if (test.teacherId === userId) {
          await deleteDoc(doc(db, 'tests', test.id));
          
          // Supprimer les participants au test
          const participantsQuery = query(
            collection(db, 'testParticipants'),
            where('testId', '==', test.id)
          );
          const participantsSnapshot = await getDocs(participantsQuery);
          for (const participantDoc of participantsSnapshot.docs) {
            await deleteDoc(participantDoc.ref);
          }
        }
      }

      // 4. Supprimer les conversations de l'utilisateur
      console.log('Suppression des conversations...');
      const conversationsQuery = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', userId)
      );
      const conversationsSnapshot = await getDocs(conversationsQuery);
      for (const convDoc of conversationsSnapshot.docs) {
        // Supprimer tous les messages de cette conversation
        const messagesQuery = query(
          collection(db, 'messages'),
          where('conversationId', '==', convDoc.id)
        );
        const messagesSnapshot = await getDocs(messagesQuery);
        for (const msgDoc of messagesSnapshot.docs) {
          await deleteDoc(msgDoc.ref);
        }
        
        // Supprimer la conversation
        await deleteDoc(convDoc.ref);
      }

      // 5. Supprimer le document utilisateur
      console.log('Suppression du profil utilisateur...');
      await deleteDoc(doc(db, 'users', userId));

      // 6. Supprimer le compte Firebase Auth
      console.log('Suppression du compte Firebase Auth...');
      if (currentUser) {
        await deleteUser(currentUser);
      }

      toast.success('Votre compte a été supprimé avec succès');
      
      // Déconnexion et redirection
      logout();
      navigate('/');
    } catch (error: any) {
      console.error('Erreur lors de la suppression du compte:', error);
      
      if (error.code === 'auth/wrong-password') {
        toast.error('Mot de passe incorrect. Veuillez réessayer.');
      } else if (error.code === 'auth/invalid-credential') {
        toast.error('Identifiants invalides. Vérifiez votre mot de passe.');
      } else if (error.code === 'auth/requires-recent-login') {
        toast.error('Pour des raisons de sécurité, veuillez vous reconnecter puis réessayer');
        logout();
        navigate('/login');
      } else if (error.code === 'auth/too-many-requests') {
        toast.error('Trop de tentatives. Veuillez réessayer plus tard');
      } else {
        toast.error(`Erreur: ${error.message || 'Une erreur est survenue lors de la suppression du compte'}`);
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
          <p>Vous devez être connecté pour accéder aux paramètres.</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper withWhiteContainer>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold mb-2">Paramètres</h1>
          <p className="text-muted-foreground">
            Gérez votre compte et vos préférences
          </p>
        </div>

        {/* Informations du compte */}
        <Card>
          <CardHeader>
            <CardTitle>Informations du compte</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Photo de profil */}
            <div>
              <Label className="mb-3 block">Photo de profil</Label>
              <div className="flex items-center gap-4">
                <Avatar className="h-24 w-24">
                  <AvatarImage src={user.avatar} alt={user.firstName} />
                  <AvatarFallback className="text-2xl gradient-primary text-primary-foreground">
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
                        Upload...
                      </>
                    ) : (
                      <>
                        <Camera className="h-4 w-4 mr-2" />
                        Changer la photo
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    JPG, PNG ou GIF (max. 5MB)
                  </p>
                </div>
              </div>
            </div>

            {/* Image de bannière */}
            <div>
              <Label className="mb-3 block">Image de bannière</Label>
              <div className="space-y-3">
                <div className="relative h-32 rounded-lg overflow-hidden border-2 border-dashed border-border">
                  {user.bannerImage ? (
                    <img
                      src={user.bannerImage}
                      alt="Bannière"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-r from-violet-100 to-purple-100 flex items-center justify-center">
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
                        Upload...
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 mr-2" />
                        {user.bannerImage ? 'Changer la bannière' : 'Ajouter une bannière'}
                      </>
                    )}
                  </Button>
                  <p className="text-xs text-muted-foreground mt-2">
                    JPG, PNG ou GIF (max. 10MB) - Recommandé: 1200x300px
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t pt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Prénom</Label>
                  <Input value={user.firstName} disabled />
                </div>
                <div>
                  <Label>Nom</Label>
                  <Input value={user.lastName} disabled />
                </div>
              </div>
              <div>
                <Label>Email</Label>
                <Input value={user.email} disabled />
              </div>
              <div>
                <Label>Statut</Label>
                <Input value={user.role === 'teacher' ? 'Enseignant' : user.role === 'student' ? 'Étudiant' : 'Élève'} disabled className="capitalize" />
              </div>
            </div>
          </CardContent>
        </Card>

       

        {/* Zone de danger */}
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Zone de danger
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-medium mb-2">Supprimer mon compte</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Cette action est irréversible. Toutes vos données seront définitivement supprimées :
              </p>
              <ul className="text-sm text-muted-foreground space-y-1 mb-4 ml-4">
                <li>• Votre profil utilisateur</li>
                <li>• Tous vos cours publiés</li>
                <li>• Tous vos exercices et corrections</li>
                <li>• Tous vos tests et résultats</li>
                <li>• Toutes vos conversations et messages</li>
              </ul>
              <Button
                variant="destructive"
                onClick={() => setShowDeleteDialog(true)}
                className="gap-2"
              >
                <UserX className="h-4 w-4" />
                Supprimer mon compte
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
              Êtes-vous absolument sûr ?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>
                Cette action est <strong>irréversible</strong> et supprimera définitivement :
              </p>
              <ul className="list-disc ml-6 space-y-1">
                <li>Votre compte utilisateur</li>
                <li><strong>{courses.filter((c) => c.teacherId === user.id).length}</strong> cours</li>
                <li><strong>{exercises.filter((e) => e.teacherId === user.id).length}</strong> exercices</li>
                <li><strong>{tests.filter((t) => t.teacherId === user.id).length}</strong> tests</li>
                <li>Toutes vos conversations</li>
              </ul>
              <p className="text-destructive font-medium mt-4">
                Vous ne pourrez pas récupérer ces données !
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={() => {
                setShowDeleteDialog(false);
                setShowConfirmDialog(true);
              }}
            >
              Je comprends, continuer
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
              Confirmation finale
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-4">
              <p>
                Pour confirmer la suppression, veuillez saisir{' '}
                <strong className="text-foreground">SUPPRIMER</strong>
                {!isGoogleUser && ' et votre mot de passe'} :
              </p>
              <div className="space-y-2">
                <Label htmlFor="confirm-text">Saisir SUPPRIMER</Label>
                <Input
                  id="confirm-text"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="SUPPRIMER"
                  className="font-mono"
                  autoComplete="off"
                />
              </div>
              {!isGoogleUser && (
                <div className="space-y-2">
                  <Label htmlFor="password">Mot de passe actuel</Label>
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Votre mot de passe"
                    autoComplete="current-password"
                  />
                </div>
              )}
              {isGoogleUser && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    ℹ️ Vous serez invité à vous reconnecter avec Google pour confirmer la suppression.
                  </p>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                ⚠️ Cette action supprimera immédiatement et définitivement votre compte
                et toutes vos données associées.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
            <Button
              variant="destructive"
              onClick={handleDeleteAccount}
              disabled={confirmText !== 'SUPPRIMER' || (!isGoogleUser && !password.trim()) || deleting}
              className="gap-2"
            >
              {deleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Suppression...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4" />
                  Supprimer définitivement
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
