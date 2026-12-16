
import { t } from '@/i18n';

/**
 * Erreurs de connexion et d'inscription, traduites pour l'utilisateur.
 *
 * C'est le seul endroit qui connaît les codes de Firebase : les pages
 * n'affichent jamais un message brut (« Firebase: Error (auth/…) »).
 */

const MESSAGES: Record<string, string> = {
  // Inscription
  'auth/email-already-in-use': 'Un compte existe déjà avec cette adresse email.',
  'auth/weak-password': 'Mot de passe trop faible : 6 caractères minimum.',
  'auth/invalid-email': 'Cette adresse email ne semble pas valide.',
  'auth/missing-email': 'Indiquez votre adresse email.',
  'auth/missing-password': 'Indiquez votre mot de passe.',

  // Connexion
  'auth/invalid-credential': 'Email ou mot de passe incorrect.',
  'auth/invalid-login-credentials': 'Email ou mot de passe incorrect.',
  'auth/wrong-password': 'Email ou mot de passe incorrect.',
  'auth/user-not-found': 'Aucun compte ne correspond à cette adresse email.',
  'auth/user-disabled': 'Ce compte a été désactivé. Écrivez-nous à synerzam@gmail.com.',
  'auth/too-many-requests': 'Trop de tentatives. Patientez quelques minutes avant de réessayer.',
  'auth/requires-recent-login': 'Par sécurité, reconnectez-vous puis recommencez.',

  // Google
  'auth/popup-blocked': 'Votre navigateur a bloqué la fenêtre Google : autorisez les fenêtres pour ce site.',
  'auth/account-exists-with-different-credential':
    'Un compte existe déjà avec cette adresse : connectez-vous avec votre email et votre mot de passe.',
  'auth/credential-already-in-use': 'Ce compte Google est déjà relié à un autre compte SynerZam.',
  'auth/unauthorized-domain': 'La connexion Google n’est pas disponible depuis cette adresse du site.',
  'auth/operation-not-allowed': 'Ce mode de connexion n’est pas activé pour le moment.',
  'auth/web-storage-unsupported': 'Votre navigateur bloque les cookies nécessaires à la connexion.',

  // Réseau et service
  'auth/network-request-failed': 'Pas de connexion internet. Vérifiez votre réseau et réessayez.',
  'auth/timeout': 'Le serveur met trop de temps à répondre. Réessayez.',
  'auth/internal-error': 'Une erreur est survenue de notre côté. Réessayez dans un instant.',
  unavailable: 'Le service est momentanément indisponible. Réessayez dans un instant.',
  'permission-denied': 'Enregistrement refusé. Reconnectez-vous puis réessayez.',
};

/** L'utilisateur a fermé la fenêtre Google lui-même : rien à signaler. */
const CANCELLATIONS = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled']);

export const authErrorCode = (error: unknown): string | undefined => {
  const code = (error as { code?: unknown })?.code;
  return typeof code === 'string' ? code : undefined;
};

export const isAuthCancellation = (error: unknown) => CANCELLATIONS.has(authErrorCode(error) ?? '');

/** Message à afficher pour [error] ; [fallback] si le code est inconnu. */
export const authErrorMessage = (error: unknown, fallback: string): string => {
  const code = authErrorCode(error);
  if (code && MESSAGES[code]) return t(MESSAGES[code]);
  // Nos propres erreurs (sans code Firebase) sont déjà rédigées en français.
  if (!code && error instanceof Error && error.message && !error.message.startsWith('Firebase')) return t(error.message);
  return t(fallback);
};
