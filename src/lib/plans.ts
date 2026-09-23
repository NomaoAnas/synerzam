/**
 * Offres de la bibliothèque personnelle.
 *
 * Publier dans la bibliothèque et partager avec un code restent gratuits :
 * seuls les documents qu'on garde pour soi dépendent de l'offre. Les prix et
 * les limites viennent du serveur (api/_lib/plans.ts), qui seul fait foi ;
 * l'application mobile porte la même table.
 */
export type PlanId = 'gratuit' | 'essentiel' | 'confort' | 'illimite';

export interface Plan {
  id: PlanId;
  name: string;
  /** En francs CFA, par mois. */
  price: number;
  /** Documents personnels ; null pour illimité. */
  limit: number | null;
  tagline: string;
}

export const PLANS: Plan[] = [
  { id: 'gratuit', name: 'Gratuit', price: 0, limit: 10, tagline: 'Pour garder l’essentiel' },
  { id: 'essentiel', name: 'Essentiel', price: 500, limit: 50, tagline: 'Pour une année de cours' },
  { id: 'confort', name: 'Confort', price: 1000, limit: 200, tagline: 'Pour tout un cursus' },
  { id: 'illimite', name: 'Illimité', price: 2000, limit: null, tagline: 'Sans jamais compter' },
];

export const FREE_PLAN = PLANS[0];

export const getPlan = (id?: PlanId | null): Plan => PLANS.find((plan) => plan.id === id) ?? FREE_PLAN;

export interface Membership {
  plan: PlanId;
  /** Fin du mois payé ; passée cette date, on revient à l'offre gratuite. */
  periodEnd: Date | null;
}

/** L'offre en vigueur : celle payée tant que son mois court, sinon la gratuite. */
export const activePlan = (membership: Membership | null, now = new Date()): Plan =>
  membership?.periodEnd && membership.periodEnd > now ? getPlan(membership.plan) : FREE_PLAN;

export const formatPrice = (price: number) => (price === 0 ? 'Gratuit' : `${price.toLocaleString('fr-FR')} FCFA`);

export const limitLabel = (limit: number | null) =>
  limit === null ? 'Documents sans limite' : `${limit} documents personnels`;
