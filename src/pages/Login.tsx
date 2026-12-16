import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authErrorMessage, isAuthCancellation } from '@/lib/authErrors';
import { auth } from '@/services/firebase';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AuthDivider, GoogleButton } from '@/components/auth/AuthControls';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { t } from '@/i18n';
const messageFor = authErrorMessage;

export default function Login() {
  const { loginWithEmail, loginWithGoogle } = useAuthStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      await loginWithEmail(form.email, form.password);
      if (useAuthStore.getState().profileRequired) {
        // Inscription restée inachevée : on termine le profil.
        toast.info(t('Il manque quelques informations à votre profil.'));
        navigate('/register');
        return;
      }
      toast.success(t('Connexion réussie'));
      navigate('/');
    } catch (error) {
      toast.error(messageFor(error, 'Connexion impossible. Réessayez.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const { isNewUser } = await loginWithGoogle();
      if (isNewUser) {
        toast.info(t('Complétez votre profil pour terminer'));
        navigate('/register');
      } else {
        toast.success(t('Connexion réussie'));
        navigate('/');
      }
    } catch (error) {
      // Fenêtre Google fermée par l'utilisateur : ce n'est pas une erreur.
      if (!isAuthCancellation(error)) toast.error(messageFor(error, 'Connexion avec Google impossible. Réessayez.'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!resetEmail.trim()) {
      toast.error(t('Saisissez votre adresse email'));
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast.success(t('Email envoyé. Vérifiez votre boîte de réception'));
      setResetOpen(false);
      setResetEmail('');
    } catch (error) {
      toast.error(messageFor(error, "L'envoi de l'email a échoué"));
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <AuthLayout
      title={t('Bon retour parmi nous')}
      description={t('Connectez-vous pour publier et retrouver vos documents.')}
      footer={
        <>
          {t('Pas encore de compte ?')}{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            {t('Créer un compte')}
          </Link>
        </>
      }
    >
      <GoogleButton onClick={handleGoogle} disabled={loading} label={t('Continuer avec Google')} />

      <AuthDivider label={t('ou avec votre email')} />

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email">{t('Adresse email')}</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            placeholder={t('vous@exemple.com')}
            className="h-11"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">{t('Mot de passe')}</Label>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="text-xs font-medium text-primary hover:underline"
            >
              {t('Mot de passe oublié ?')}
            </button>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
              className="h-11 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? t('Masquer le mot de passe') : t('Afficher le mot de passe')}
              className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>

        <Button type="submit" className="h-11 w-full rounded-full text-base" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {t('Se connecter')}
        </Button>
      </form>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('Réinitialiser le mot de passe')}</DialogTitle>
            <DialogDescription>{t('Nous vous enverrons un lien pour définir un nouveau mot de passe.')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReset} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">{t('Adresse email')}</Label>
              <Input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                placeholder={t('vous@exemple.com')}
                className="h-11"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setResetOpen(false)}>
                {t('Annuler')}
              </Button>
              <Button type="submit" disabled={resetLoading}>
                {resetLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {t('Envoyer le lien')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AuthLayout>
  );
}
