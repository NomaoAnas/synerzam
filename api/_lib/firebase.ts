import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { ConfigError } from './http';

/**
 * Accès Firebase du serveur, par compte de service : il écrit les offres que
 * personne d'autre ne peut écrire (voir firestore.rules, memberships).
 *
 * La clé est fournie par la variable d'environnement FIREBASE_SERVICE_ACCOUNT
 * (le fichier JSON de la console Firebase, collé tel quel).
 */
const app = (): App => {
  const [existing] = getApps();
  if (existing) return existing;

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new ConfigError('FIREBASE_SERVICE_ACCOUNT manquant');
  try {
    return initializeApp({ credential: cert(JSON.parse(raw)) });
  } catch {
    throw new ConfigError('FIREBASE_SERVICE_ACCOUNT illisible');
  }
};

export const adminAuth = () => getAuth(app());
export const adminDb = () => getFirestore(app());
