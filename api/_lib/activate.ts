import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getTransaction } from './fedapay';
import { adminDb } from './firebase';
import { PAID_PLANS, PERIOD_DAYS, isPaidPlanId } from './plans';

export interface ActivationResult {
  status: 'approved' | 'pending' | 'refused' | 'invalid';
  plan?: string;
  periodEnd?: string;
}

/**
 * Active l'offre payée par une transaction FedaPay.
 *
 * La transaction est relue chez FedaPay avec la clé secrète : un avis de
 * paiement, d'où qu'il vienne, n'est jamais cru sur parole. Le montant doit
 * correspondre au prix de l'offre, et une même transaction ne compte qu'une
 * fois — un avis reçu deux fois n'ajoute pas deux mois.
 */
export const activateFromTransaction = async (transactionId: number): Promise<ActivationResult> => {
  const transaction = await getTransaction(transactionId);

  if (transaction.status === 'pending') return { status: 'pending' };
  if (transaction.status !== 'approved') return { status: 'refused' };

  const uid = transaction.custom_metadata?.uid;
  const plan = transaction.custom_metadata?.plan;
  if (typeof uid !== 'string' || !isPaidPlanId(plan) || transaction.amount !== PAID_PLANS[plan].price) {
    console.error('Transaction inattendue', transaction.id, transaction.amount, transaction.custom_metadata);
    return { status: 'invalid' };
  }

  const db = adminDb();
  const paymentRef = db.collection('payments').doc(String(transaction.id));
  const membershipRef = db.collection('memberships').doc(uid);

  return db.runTransaction(async (write) => {
    const payment = await write.get(paymentRef);
    const membership = await write.get(membershipRef);

    if (payment.data()?.status === 'approved') {
      const known = membership.data()?.periodEnd;
      return {
        status: 'approved' as const,
        plan,
        periodEnd: known instanceof Timestamp ? known.toDate().toISOString() : undefined,
      };
    }

    // La même offre encore en cours se prolonge ; sinon, trente jours à partir
    // d'aujourd'hui.
    const now = Date.now();
    const current = membership.data();
    const currentEnd = current?.periodEnd instanceof Timestamp ? current.periodEnd.toMillis() : 0;
    const start = current?.plan === plan && currentEnd > now ? currentEnd : now;
    const periodEnd = Timestamp.fromMillis(start + PERIOD_DAYS * 24 * 60 * 60 * 1000);

    write.set(
      membershipRef,
      { plan, periodEnd, lastTransactionId: transaction.id, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );
    write.set(
      paymentRef,
      { uid, plan, amount: transaction.amount, status: 'approved', processedAt: FieldValue.serverTimestamp() },
      { merge: true },
    );

    return { status: 'approved' as const, plan, periodEnd: periodEnd.toDate().toISOString() };
  });
};
