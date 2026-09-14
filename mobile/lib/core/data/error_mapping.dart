import 'package:firebase_auth/firebase_auth.dart';
import 'package:synerzam/core/error/failure.dart';

/// Messages Firebase traduits : un code brut n'aide personne.
const _authMessages = {
  'invalid-credential': 'Email ou mot de passe incorrect',
  'wrong-password': 'Email ou mot de passe incorrect',
  'user-not-found': 'Aucun compte ne correspond à cet email',
  'invalid-email': 'Adresse email invalide',
  'user-disabled': 'Ce compte a été désactivé',
  'too-many-requests': 'Trop de tentatives. Réessayez dans quelques minutes',
  'email-already-in-use': 'Un compte existe déjà avec cet email',
  'weak-password': 'Mot de passe trop faible : 6 caractères minimum',
  'operation-not-allowed': "Ce mode de connexion n'est pas activé",
  'popup-closed-by-user': 'Connexion annulée',
  'web-context-canceled': 'Connexion annulée',
  'canceled': 'Connexion annulée',
};

/// Traduit une erreur technique (Firebase aujourd'hui) en erreur métier.
/// C'est le seul endroit qui connaît les codes d'erreur de Firebase.
Failure mapError(Object error) {
  if (error is Failure) return error;

  if (error is FirebaseAuthException) {
    if (error.code == 'network-request-failed') return const NetworkFailure();
    return AuthFailure(_authMessages[error.code] ?? 'Authentification impossible. Réessayez.');
  }

  if (error is FirebaseException) {
    return switch (error.code) {
      'permission-denied' => const PermissionFailure(),
      'not-found' => const NotFoundFailure(),
      'unavailable' || 'deadline-exceeded' => const NetworkFailure(),
      _ => const UnknownFailure(),
    };
  }

  return const UnknownFailure();
}

/// Exécute un appel distant et ne laisse remonter que des [Failure].
Future<T> guard<T>(Future<T> Function() action) async {
  try {
    return await action();
  } catch (error) {
    throw mapError(error);
  }
}
