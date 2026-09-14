import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { toast } from 'sonner';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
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

/** Messages Firebase traduits : un code brut n'aide personne. */
const AUTH_ERRORS: Record<string, string> = {
  'auth/invalid-credential': 'Email ou mot de passe incorrect',
  'auth/wrong-password': 'Email ou mot de passe incorrect',
  'auth/user-not-found': 'Aucun compte ne correspond à cet email',
  'auth/invalid-email': 'Adresse email invalide',
  'auth/user-disabled': 'Ce compte a été désactivé',
  'auth/too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes',
  'auth/popup-closed-by-user': 'Connexion annulée',
  'auth/popup-blocked': 'Fenêtre bloquée : autorisez les pop-ups pour ce site',
};

const messageFor = (error: unknown, fallback: string) => {
  const code = (error as { code?: string })?.code;
  return (code && AUTH_ERRORS[code]) || fallback;
};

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
      toast.success('Connexion réussie');
      navigate('/');
    } catch (error) {
      toast.error(messageFor(error, 'Connexion impossible. Réessayez'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    try {
      const { isNewUser } = await loginWithGoogle();
      if (isNewUser) {
        toast.info('Complétez votre profil pour terminer');
        navigate('/register');
      } else {
        toast.success('Connexion réussie');
        navigate('/');
      }
    } catch (error) {
      toast.error(messageFor(error, 'Connexion avec Google impossible'));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!resetEmail.trim()) {
      toast.error('Saisissez votre adresse email');
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      toast.success('Email envoyé. Vérifiez votre boîte de réception');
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
      title="Bon retour parmi nous"
      description="Connectez-vous pour publier et retrouver vos documents."
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <GoogleButton onClick={handleGoogle} disabled={loading} label="Continuer avec Google" />

      <AuthDivider label="ou avec votre email" />

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-1.5">
          <Label htmlFor="email">Adresse email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            placeholder="vous@exemple.com"
            className="h-11"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Mot de passe</Label>
            <button
              type="button"
              onClick={() => setResetOpen(true)}
              className="text-xs font-medium text-primary hover:underline"
            >
              Mot de passe oublié ?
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
              aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
              className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {showPassword ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </div>

        <Button type="submit" className="h-11 w-full rounded-full text-base" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Se connecter
        </Button>
      </form>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Réinitialiser le mot de passe</DialogTitle>
            <DialogDescription>Nous vous enverrons un lien pour définir un nouveau mot de passe.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReset} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-email">Adresse email</Label>
              <Input
                id="reset-email"
                type="email"
                required
                value={resetEmail}
                onChange={(event) => setResetEmail(event.target.value)}
                placeholder="vous@exemple.com"
                className="h-11"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setResetOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={resetLoading}>
                {resetLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Envoyer le lien
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AuthLayout>
  );
}
