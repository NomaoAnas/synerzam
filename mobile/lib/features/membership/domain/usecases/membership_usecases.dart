import 'package:synerzam/features/membership/domain/entities/plan.dart';
import 'package:synerzam/features/membership/domain/repositories/membership_repository.dart';

/// Suit l'offre d'un utilisateur : elle change dès que le paiement est validé.
class WatchMembership {
  const WatchMembership(this._memberships);
  final MembershipRepository _memberships;

  Stream<Membership> call(String userId) => _memberships.watch(userId);
}

/// Ouvre le paiement d'une offre. L'offre gratuite ne se paie pas.
class StartCheckout {
  const StartCheckout(this._memberships);
  final MembershipRepository _memberships;

  Future<Uri> call(Plan plan) {
    if (!plan.isPaid) throw const MembershipFailure('Cette offre est déjà gratuite');
    return _memberships.startCheckout(plan);
  }
}
