import { Link } from 'react-router-dom';
import { BookLock } from 'lucide-react';
import type { PersonalQuota } from '@/hooks/useMembership';
import { cn } from '@/lib/utils';

/** Jauge de la bibliothèque personnelle : ce qui est utilisé, ce qui reste. */
export const QuotaBar = ({ quota, className }: { quota: PersonalQuota; className?: string }) => {
  const { used, limit, plan, canAdd } = quota;
  const share = limit === null ? 0 : Math.min(100, Math.round((used / limit) * 100));

  return (
    <div className={cn('rounded-xl border border-border bg-card p-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <BookLock className="h-4 w-4 text-primary" aria-hidden />
          Offre {plan.name}
        </p>
        <p className={cn('font-numeric text-sm', canAdd ? 'text-muted-foreground' : 'text-destructive')}>
          {limit === null ? `${used} documents · sans limite` : `${used} / ${limit} documents`}
        </p>
      </div>

      {limit !== null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" role="presentation">
          <div
            className={cn('h-full rounded-full transition-[width] duration-500', canAdd ? 'bg-primary' : 'bg-destructive')}
            style={{ width: `${share}%` }}
          />
        </div>
      )}

      <p className="mt-3 text-sm text-muted-foreground">
        {canAdd
          ? 'Publier dans la bibliothèque ou partager avec un code reste gratuit et sans limite.'
          : 'Votre bibliothèque personnelle est pleine : vos documents restent lisibles, mais vous ne pouvez plus en ajouter.'}{' '}
        <Link to="/abonnement" className="font-semibold text-primary hover:underline">
          {canAdd ? 'Voir les offres' : 'Augmenter la limite'}
        </Link>
      </p>
    </div>
  );
};

/** Rappel court, sous le choix de diffusion d'un formulaire de publication. */
export const QuotaHint = ({ quota }: { quota: PersonalQuota }) => {
  if (quota.limit === null) return null;
  return (
    <p className={cn('text-xs', quota.canAdd ? 'text-muted-foreground' : 'text-destructive')}>
      {quota.canAdd
        ? `${quota.used} / ${quota.limit} documents dans votre bibliothèque personnelle.`
        : `Bibliothèque personnelle pleine (${quota.used} / ${quota.limit}).`}{' '}
      <Link to="/abonnement" className="font-semibold text-primary hover:underline">
        {quota.canAdd ? 'Augmenter la limite' : 'Voir les offres'}
      </Link>
    </p>
  );
};
