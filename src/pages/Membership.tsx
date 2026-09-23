import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Check, Loader2, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/common/PageHeader';
import { QuotaBar } from '@/components/membership/QuotaBar';
import { usePersonalQuota } from '@/hooks/useMembership';
import { useAuthStore } from '@/store/authStore';
import { useCourseStore } from '@/store/courseStore';
import { useExerciseStore } from '@/store/exerciseStore';
import { confirmPayment, startCheckout } from '@/services/membershipService';
import { PLANS, formatPrice, limitLabel, type PlanId } from '@/lib/plans';
import { formatDate } from '@/lib/content';
import { cn } from '@/lib/utils';

type Confirmation = 'confirming' | 'approved' | 'pending' | 'refused' | null;

/**
 * Offres de la bibliothèque personnelle : ce que l'on garde pour soi.
 *
 * La page sert aussi de retour de paiement : FedaPay y renvoie avec
 * l'identifiant de la transaction, que le serveur revérifie chez lui.
 */
const Membership = () => {
  const [params, setParams] = useSearchParams();
  const { user } = useAuthStore();
  const quota = usePersonalQuota();
  const { fetchTeacherCourses } = useCourseStore();
  const { fetchTeacherExercises } = useExerciseStore();

  const [busy, setBusy] = useState<PlanId | null>(null);
  const [confirmation, setConfirmation] = useState<Confirmation>(null);

  // La jauge compte les documents de l'auteur : il faut les avoir chargés.
  useEffect(() => {
    if (!user?.id) return;
    fetchTeacherCourses(user.id);
    fetchTeacherExercises(user.id);
  }, [user?.id, fetchTeacherCourses, fetchTeacherExercises]);

  // Retour de la page de paiement.
  const transactionId = params.get('id');
  useEffect(() => {
    if (!transactionId) return;
    setConfirmation('confirming');
    confirmPayment(transactionId)
      .then((result) => {
        setConfirmation(result.status === 'approved' ? 'approved' : result.status === 'pending' ? 'pending' : 'refused');
      })
      .catch(() => setConfirmation('refused'))
      .finally(() => {
        setParams(
          (current) => {
            const next = new URLSearchParams(current);
            next.delete('id');
            next.delete('status');
            return next;
          },
          { replace: true },
        );
      });
  }, [transactionId, setParams]);

  const choose = async (plan: PlanId) => {
    if (!user) {
      toast.error('Connectez-vous pour choisir une offre');
      return;
    }
    setBusy(plan);
    try {
      const { url } = await startCheckout(plan);
      window.location.href = url;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Le paiement n’a pas pu démarrer');
      setBusy(null);
    }
  };

  return (
    <div className="page-container py-10 md:py-14">
      <PageHeader
        eyebrow="Bibliothèque personnelle"
        title="Choisissez votre offre"
        description="Publier un document ou le partager avec un code reste gratuit, sans limite. Seuls les documents que vous gardez pour vous — votre bibliothèque personnelle — dépendent de votre offre."
      />

      {confirmation && (
        <div
          className={cn(
            'mt-8 flex items-center gap-3 rounded-xl border p-4 text-sm',
            confirmation === 'approved'
              ? 'border-success/30 bg-success/5'
              : confirmation === 'refused'
                ? 'border-destructive/30 bg-destructive/5'
                : 'border-border bg-card',
          )}
          role="status"
        >
          {confirmation === 'confirming' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {confirmation === 'approved' && <Check className="h-4 w-4 text-success" aria-hidden />}
          <span>
            {confirmation === 'confirming' && 'Vérification du paiement…'}
            {confirmation === 'approved' && 'Paiement reçu, votre offre est active. Merci !'}
            {confirmation === 'pending' && 'Paiement en cours de traitement : votre offre s’activera d’elle-même.'}
            {confirmation === 'refused' && 'Le paiement n’a pas abouti. Aucun montant n’a été débité.'}
          </span>
        </div>
      )}

      {user && quota.loaded && (
        <div className="mt-8 max-w-xl">
          <QuotaBar quota={quota} />
          {quota.membership?.periodEnd && quota.plan.price > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              Offre {quota.plan.name} active jusqu’au {formatDate(quota.membership.periodEnd.toISOString())}.
            </p>
          )}
        </div>
      )}

      <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {PLANS.map((plan) => {
          const current = quota.loaded && quota.plan.id === plan.id;
          return (
            <li
              key={plan.id}
              className={cn(
                'flex flex-col rounded-2xl border bg-card p-6',
                current ? 'border-primary shadow-warm-md' : 'border-border',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{plan.name}</h2>
                {current && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                    Votre offre
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

              <p className="mt-5 font-numeric text-2xl font-bold">
                {formatPrice(plan.price)}
                {plan.price > 0 && <span className="text-sm font-normal text-muted-foreground"> / mois</span>}
              </p>

              <ul className="mt-5 flex-1 space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  {limitLabel(plan.limit)}
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  Publication et partage par code sans limite
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden />
                  Site et application Android
                </li>
              </ul>

              {plan.price === 0 ? (
                <p className="mt-6 text-sm text-muted-foreground">Offre de départ, sans rien à faire.</p>
              ) : (
                <Button
                  onClick={() => choose(plan.id)}
                  disabled={busy !== null}
                  variant={current ? 'outline' : 'default'}
                  className="mt-6 w-full rounded-full"
                >
                  {busy === plan.id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Ouverture du paiement…
                    </>
                  ) : current ? (
                    'Prolonger d’un mois'
                  ) : (
                    'Choisir cette offre'
                  )}
                </Button>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-10 max-w-3xl space-y-3 text-sm text-muted-foreground">
        <p className="flex items-start gap-2">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          Paiement par mobile money — Orange Money, Wave, MTN, Moov — sur une page sécurisée de notre prestataire
          FedaPay. SynerZam ne voit jamais votre code.
        </p>
        <p>
          Il n’y a pas de prélèvement automatique : chaque mois se paie séparément. Si vous ne renouvelez pas, vos
          documents restent lisibles et téléchargeables ; vous ne pouvez simplement plus en ajouter au-delà de{' '}
          {PLANS[0].limit} documents personnels.
        </p>
        {!user && (
          <p>
            <Link to="/login" className="font-semibold text-primary hover:underline">
              Connectez-vous
            </Link>{' '}
            pour choisir une offre.
          </p>
        )}
      </div>
    </div>
  );
};

export default Membership;
