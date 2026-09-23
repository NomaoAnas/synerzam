import 'package:synerzam/features/membership/domain/entities/plan.dart';

/// Offre de l'utilisateur et ouverture d'un paiement.
///
/// L'offre est écrite par le serveur seul, après vérification du paiement :
/// l'application la lit, elle ne peut pas l'accorder.
abstract interface class MembershipRepository {
  Stream<Membership> watch(String userId);

  /// Ouvre un paiement mobile money et renvoie la page de paiement à afficher.
  Future<Uri> startCheckout(Plan plan);
}

/// Message prêt à montrer quand un paiement ne peut pas démarrer.
class MembershipFailure implements Exception {
  const MembershipFailure(this.message);

  final String message;

  @override
  String toString() => message;
}
