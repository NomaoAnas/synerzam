import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/membership/domain/entities/plan.dart';

void main() {
  final now = DateTime(2026, 9, 23, 10);

  test('l’offre payée vaut tant que son mois court', () {
    final membership = Membership(plan: Plan.confort, periodEnd: now.add(const Duration(days: 3)));
    expect(membership.activePlan(now), Plan.confort);
    expect(membership.isActive(now), isTrue);
  });

  test('passé la fin du mois, on revient à l’offre gratuite', () {
    final membership = Membership(plan: Plan.confort, periodEnd: now.subtract(const Duration(minutes: 1)));
    expect(membership.activePlan(now), Plan.gratuit);
    expect(membership.isActive(now), isFalse);
    expect(Membership.none.activePlan(now), Plan.gratuit);
  });

  test('la bibliothèque gratuite se remplit à dix documents', () {
    expect(const PersonalQuota(plan: Plan.gratuit, used: 9).canAdd, isTrue);
    expect(const PersonalQuota(plan: Plan.gratuit, used: 10).isFull, isTrue);
    expect(const PersonalQuota(plan: Plan.gratuit, used: 5).share, .5);
  });

  test('l’offre illimitée n’est jamais pleine', () {
    const quota = PersonalQuota(plan: Plan.illimite, used: 5000);
    expect(quota.canAdd, isTrue);
    expect(quota.limit, isNull);
    expect(quota.share, 0);
  });

  test('chaque offre garde son identifiant, celui du serveur', () {
    expect(Plan.fromId('confort'), Plan.confort);
    expect(Plan.fromId('inconnu'), Plan.gratuit);
    expect(Plan.gratuit.isPaid, isFalse);
    expect(Plan.essentiel.price, 500);
  });
}
