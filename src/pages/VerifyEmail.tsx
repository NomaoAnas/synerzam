import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Loader2, MailCheck } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { authErrorMessage } from '@/lib/authErrors';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/button';

import { t } from '@/i18n';
/** Délai avant de pouvoir renvoyer le lien, pour ne pas inonder la boîte. */
const RESEND_DELAY = 60;

/**
 * Après une inscription par email : le compte existe, mais l'adresse doit
 * être confirmée avant de publier. La lecture du site reste libre.
 */
export default function VerifyEmail() {
  const { firebaseUser, emailVerified, sendVerificationEmail, refreshEmailVerification, logout } = useAuthStore();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);
  const [cooldown, setCooldown] = useState(RESEND_DELAY);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  // Retour sur l'onglet après avoir cliqué le lien : on revérifie tout seul.
  useEffect(() => {
    const onFocus = () => {
      refreshEmailVerification().catch(() => undefined);
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshEmailVerification]);

  if (!firebaseUser) return <Navigate to="/login" replace />;
  if (emailVerified) return <Navigate to="/studio" replace />;

  const check = async () => {
    setChecking(true);
    try {
      if (await refreshEmailVerification()) {
        toast.success(t('Adresse confirmée. Bienvenue !'));
        navigate('/studio', { replace: true });
      } else {
        toast.error(t('Pas encore confirmée : cliquez le lien reçu par email.'));
      }
    } catch (error) {
      toast.error(authErrorMessage(error, 'Vérification impossible. Réessayez.'));
    } finally {
      setChecking(false);
    }
  };

  const resend = async () => {
    try {
      await sendVerificationEmail();
      setCooldown(RESEND_DELAY);
      toast.success(t('Un nouveau lien vient de partir.'));
    } catch (error) {
      toast.error(authErrorMessage(error, 'Envoi impossible pour le moment. Réessayez plus tard.'));
    }
  };

  return (
    <AuthLayout
      title={t('Vérifiez votre adresse email')}
      description={t('Un dernier pas avant de publier : confirmez que cette adresse est bien la vôtre.')}
      footer={
        <button type="button" onClick={() => logout().then(() => navigate('/'))} className="font-semibold text-primary hover:underline">
          {t('Se déconnecter')}
        </button>
      }
    >
      <div className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <MailCheck className="h-5 w-5" aria-hidden />
        </span>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {t('Nous avons envoyé un lien à')}{' '}<span className="font-semibold text-foreground">{firebaseUser.email}</span>{t('. Ouvrez-le, puis revenez ici. Pensez à regarder dans les courriers indésirables.')}
        </p>
      </div>

      <div className="mt-6 space-y-3">
        <Button type="button" onClick={check} disabled={checking} className="h-12 w-full rounded-full text-base">
          {checking && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />}
          {t('J’ai confirmé mon adresse')}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={resend}
          disabled={cooldown > 0}
          className="h-12 w-full rounded-full text-base"
        >
          {cooldown > 0 ? t('Renvoyer le lien ({{cooldown}} s)', { cooldown }) : t('Renvoyer le lien')}
        </Button>
      </div>
    </AuthLayout>
  );
}
