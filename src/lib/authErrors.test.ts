import { describe, expect, it } from 'vitest';
import { authErrorMessage, isAuthCancellation } from './authErrors';

const firebaseError = (code: string) =>
  Object.assign(new Error(`Firebase: Error (${code}).`), { code });

describe('authErrorMessage', () => {
  it('traduit un email déjà utilisé, sans jamais montrer le message de Firebase', () => {
    const message = authErrorMessage(firebaseError('auth/email-already-in-use'), 'repli');
    expect(message).toBe('Un compte existe déjà avec cette adresse email.');
    expect(message).not.toContain('Firebase');
  });

  it('traduit les échecs de connexion Google', () => {
    expect(authErrorMessage(firebaseError('auth/popup-blocked'), 'repli')).toContain('bloqué la fenêtre Google');
    expect(authErrorMessage(firebaseError('auth/network-request-failed'), 'repli')).toContain('Pas de connexion');
    expect(authErrorMessage(firebaseError('auth/account-exists-with-different-credential'), 'repli')).toContain(
      'Un compte existe déjà',
    );
  });

  it('un code inconnu donne le message de repli, pas le texte brut', () => {
    expect(authErrorMessage(firebaseError('auth/quelque-chose-de-nouveau'), 'Réessayez.')).toBe('Réessayez.');
    expect(authErrorMessage(new Error('Firebase: Error (auth/x).'), 'Réessayez.')).toBe('Réessayez.');
  });

  it('garde nos propres messages, déjà rédigés', () => {
    expect(authErrorMessage(new Error('Aucun utilisateur connecté'), 'repli')).toBe('Aucun utilisateur connecté');
  });

  it('une fenêtre Google fermée par l’utilisateur n’est pas une erreur', () => {
    expect(isAuthCancellation(firebaseError('auth/popup-closed-by-user'))).toBe(true);
    expect(isAuthCancellation(firebaseError('auth/cancelled-popup-request'))).toBe(true);
    expect(isAuthCancellation(firebaseError('auth/popup-blocked'))).toBe(false);
  });
});
