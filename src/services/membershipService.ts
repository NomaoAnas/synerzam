import { Timestamp, doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from './firebase';
import type { Membership, PlanId } from '@/lib/plans';

/**
 * Offre de l'utilisateur et paiements.
 *
 * L'offre est écrite par le serveur seul (api/payments) : le navigateur la
 * lit, il ne peut pas se l'accorder — voir firestore.rules, memberships.
 */
export const watchMembership = (userId: string, onChange: (membership: Membership | null) => void) =>
  onSnapshot(
    doc(db, 'memberships', userId),
    (snapshot) => {
      const data = snapshot.data();
      if (!data) return onChange(null);
      onChange({
        plan: data.plan as PlanId,
        periodEnd: data.periodEnd instanceof Timestamp ? data.periodEnd.toDate() : null,
      });
    },
    () => onChange(null),
  );

const post = async <T>(path: string, body: unknown, withToken: boolean): Promise<T> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (withToken) {
    const token = await auth.currentUser?.getIdToken();
    if (!token) throw new Error('Connectez-vous pour choisir une offre');
    headers.Authorization = `Bearer ${token}`;
  }
  const response = await fetch(path, { method: 'POST', headers, body: JSON.stringify(body) });
  const data = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) throw new Error(data.error ?? 'Le paiement n’a pas pu démarrer');
  return data as T;
};

/** Ouvre un paiement mobile money : renvoie la page de paiement FedaPay. */
export const startCheckout = (plan: PlanId) => post<{ url: string }>('/api/payments/checkout', { plan }, true);

/** Au retour du paiement : le serveur revérifie la transaction chez FedaPay. */
export const confirmPayment = (transactionId: string) =>
  post<{ status: string; plan?: string; periodEnd?: string }>('/api/payments/confirm', { id: transactionId }, false);
