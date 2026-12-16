import 'package:synerzam/core/i18n/i18n.dart';

/// Erreur métier.
///
/// Les couches de données traduisent les erreurs propres à chaque technologie
/// (Firebase, Appwrite, réseau…) en l'un de ces cas. La présentation n'a ainsi
/// jamais à connaître l'outil qui a échoué, et changer de base de données ne
/// change pas la façon dont les erreurs remontent jusqu'à l'écran.
sealed class Failure implements Exception {
  const Failure(this.message);

  /// Message prêt à être affiché, en français.
  final String message;

  @override
  String toString() => message;
}

final class NetworkFailure extends Failure {
  const NetworkFailure([super.message = 'Connexion impossible. Vérifiez votre accès à internet.']);
}

final class NotFoundFailure extends Failure {
  const NotFoundFailure([super.message = 'Ce document est introuvable.']);
}

final class PermissionFailure extends Failure {
  const PermissionFailure([super.message = "Vous n'avez pas l'autorisation d'effectuer cette action."]);
}

final class AuthFailure extends Failure {
  const AuthFailure(super.message);
}

final class ValidationFailure extends Failure {
  const ValidationFailure(super.message);
}

final class StorageFailure extends Failure {
  const StorageFailure([super.message = "L'envoi du fichier a échoué. Réessayez."]);
}

final class UnknownFailure extends Failure {
  const UnknownFailure([super.message = 'Une erreur inattendue est survenue.']);
}

/// Message affichable pour n'importe quelle erreur remontée jusqu'à l'écran,
/// dans la langue de l'application : les messages sont écrits en français.
String describeError(Object error) => t(error is Failure ? error.message : const UnknownFailure().message);
