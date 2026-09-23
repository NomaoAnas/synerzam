import { activateFromTransaction } from '../_lib/activate';
import { HttpError, handle, json } from '../_lib/http';

/**
 * Retour de la page de paiement : le site (ou l'application) annonce une
 * transaction, le serveur la relit chez FedaPay et active l'offre si elle est
 * payée. Rien à protéger ici : l'identifiant seul ne débloque rien.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const body = (await request.json().catch(() => ({}))) as { id?: unknown };
    const transactionId = Number(body.id);
    if (!Number.isInteger(transactionId) || transactionId <= 0) throw new HttpError(400, 'Paiement inconnu');
    return json(await activateFromTransaction(transactionId));
  });
