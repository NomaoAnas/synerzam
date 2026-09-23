import { activateFromTransaction } from '../_lib/activate';
import { handle, json } from '../_lib/http';

/**
 * Avis de FedaPay (transaction.approved, transaction.declined…).
 *
 * L'avis ne sert que de signal : la transaction est relue chez FedaPay avant
 * toute activation, si bien qu'un faux avis ne débloque rien. On répond
 * toujours 200, sans quoi FedaPay réessaie sans fin.
 */
export const POST = (request: Request) =>
  handle(async () => {
    const event = (await request.json().catch(() => null)) as { name?: unknown; entity?: { id?: unknown } } | null;
    const transactionId = Number(event?.entity?.id);

    if (typeof event?.name === 'string' && event.name.startsWith('transaction.') && Number.isInteger(transactionId)) {
      try {
        await activateFromTransaction(transactionId);
      } catch (error) {
        console.error('Avis FedaPay non traité', transactionId, error);
      }
    }

    return json({ received: true });
  });
