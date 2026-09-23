import { adminAuth } from './firebase';

/** Variable d'environnement absente : le paiement n'est pas encore configuré. */
export class ConfigError extends Error {}

/** Erreur à renvoyer telle quelle au client. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Enveloppe commune : traduit les erreurs, sans jamais livrer de détail interne. */
export const handle = (run: () => Promise<Response>) =>
  run().catch((error: unknown) => {
    if (error instanceof HttpError) return json({ error: error.message }, error.status);
    if (error instanceof ConfigError) {
      console.error('Configuration :', error.message);
      return json({ error: 'Le paiement n’est pas encore configuré.' }, 503);
    }
    console.error(error);
    return json({ error: 'Une erreur est survenue, réessayez.' }, 500);
  });

/** Utilisateur Firebase à l'origine de la requête (jeton dans « Authorization »). */
export const requireUser = async (request: Request) => {
  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Connectez-vous pour choisir une offre');
  try {
    return await adminAuth().verifyIdToken(token);
  } catch {
    throw new HttpError(401, 'Session expirée, reconnectez-vous');
  }
};
