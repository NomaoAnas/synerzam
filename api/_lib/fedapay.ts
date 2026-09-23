import { ConfigError, HttpError } from './http';

/**
 * FedaPay : paiements par mobile money (Orange Money, Wave, MTN, Moov…).
 *
 * Deux variables d'environnement : FEDAPAY_SECRET_KEY et FEDAPAY_ENV
 * (« sandbox » pour les essais, « live » en vrai).
 */
const BASES = { sandbox: 'https://sandbox-api.fedapay.com/v1', live: 'https://api.fedapay.com/v1' };

const config = () => {
  const key = process.env.FEDAPAY_SECRET_KEY;
  if (!key) throw new ConfigError('FEDAPAY_SECRET_KEY manquant');
  return { key, base: process.env.FEDAPAY_ENV === 'live' ? BASES.live : BASES.sandbox };
};

const call = async (path: string, init: RequestInit = {}): Promise<unknown> => {
  const { key, base } = config();
  const response = await fetch(base + path, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...init.headers,
    },
  });
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error('FedaPay', path, response.status, body);
    throw new HttpError(502, 'Le service de paiement ne répond pas, réessayez dans un instant.');
  }
  return body;
};

export interface FedaTransaction {
  id: number;
  /** « pending », « approved », « declined », « canceled »… */
  status: string;
  amount: number;
  custom_metadata?: Record<string, unknown> | null;
}

/** Les réponses enveloppent l'objet sous une clé « v1/transaction ». */
const unwrap = (body: unknown): FedaTransaction => {
  const record = (body ?? {}) as Record<string, unknown>;
  return (record['v1/transaction'] ?? record) as FedaTransaction;
};

export interface NewTransaction {
  description: string;
  amount: number;
  currency: { iso: string };
  callback_url: string;
  custom_metadata: Record<string, string>;
  customer?: { email?: string; firstname?: string; lastname?: string };
}

export const createTransaction = async (input: NewTransaction) =>
  unwrap(await call('/transactions', { method: 'POST', body: JSON.stringify(input) }));

/** Page de paiement hébergée par FedaPay, où l'on choisit son opérateur. */
export const createPaymentUrl = async (transactionId: number) => {
  const body = (await call(`/transactions/${transactionId}/token`, { method: 'POST' })) as { url?: unknown };
  if (typeof body.url !== 'string') throw new HttpError(502, 'Le paiement n’a pas pu démarrer, réessayez.');
  return body.url;
};

export const getTransaction = async (transactionId: number) => unwrap(await call(`/transactions/${transactionId}`));
