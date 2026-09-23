/**
 * Offres de la bibliothèque personnelle, côté serveur : c'est ici que le prix
 * fait foi, jamais ce que le navigateur annonce.
 *
 * Mêmes valeurs que src/lib/plans.ts (site) et
 * mobile/lib/features/membership/domain/entities/plan.dart (application).
 */
export type PaidPlanId = 'essentiel' | 'confort' | 'illimite';

export interface PaidPlan {
  id: PaidPlanId;
  name: string;
  /** En francs CFA, par mois. */
  price: number;
  /** Documents personnels ; null pour illimité. */
  limit: number | null;
}

export const PAID_PLANS: Record<PaidPlanId, PaidPlan> = {
  essentiel: { id: 'essentiel', name: 'Essentiel', price: 500, limit: 50 },
  confort: { id: 'confort', name: 'Confort', price: 1000, limit: 200 },
  illimite: { id: 'illimite', name: 'Illimité', price: 2000, limit: null },
};

/** Un paiement ouvre trente jours. Le mobile money ne prélève pas tout seul. */
export const PERIOD_DAYS = 30;

export const isPaidPlanId = (value: unknown): value is PaidPlanId =>
  typeof value === 'string' && Object.hasOwn(PAID_PLANS, value);
