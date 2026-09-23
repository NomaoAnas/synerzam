import { FieldValue } from 'firebase-admin/firestore';
import { createPaymentUrl, createTransaction } from '../_lib/fedapay';
import { adminDb } from '../_lib/firebase';
import { HttpError, handle, json, requireUser } from '../_lib/http';
import { PAID_PLANS, PERIOD_DAYS, isPaidPlanId } from '../_lib/plans';

const SITE_URL = process.env.SITE_URL ?? 'https://synerzam.vercel.app';

/**
 * Ouvre un paiement mobile money pour une offre et renvoie la page de
 * paiement. L'utilisateur et l'offre sont inscrits dans la transaction :
 * c'est ce que le serveur relira pour activer l'offre, jamais le navigateur.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const user = await requireUser(request);
    const body = (await request.json().catch(() => ({}))) as { plan?: unknown };
    if (!isPaidPlanId(body.plan)) throw new HttpError(400, 'Offre inconnue');

    const offer = PAID_PLANS[body.plan];
    const [firstname, ...rest] = (user.name ?? '').trim().split(/\s+/).filter(Boolean);

    const transaction = await createTransaction({
      description: `SynerZam — offre ${offer.name}, ${PERIOD_DAYS} jours`,
      amount: offer.price,
      currency: { iso: 'XOF' },
      callback_url: `${SITE_URL}/abonnement`,
      custom_metadata: { uid: user.uid, plan: offer.id },
      ...(user.email
        ? { customer: { email: user.email, firstname: firstname ?? 'Membre', lastname: rest.join(' ') || 'SynerZam' } }
        : {}),
    });

    await adminDb()
      .collection('payments')
      .doc(String(transaction.id))
      .set({
        uid: user.uid,
        plan: offer.id,
        amount: offer.price,
        status: 'pending',
        createdAt: FieldValue.serverTimestamp(),
      });

    return json({ url: await createPaymentUrl(transaction.id), transactionId: transaction.id });
  });
