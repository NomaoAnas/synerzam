import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/membership/domain/entities/plan.dart';
import 'package:synerzam/features/studio/presentation/providers/studio_providers.dart';

/// Offre de l'utilisateur connecté, suivie en direct : elle change d'elle-même
/// dès que le paiement est validé, même s'il a eu lieu dans le navigateur.
final membershipProvider = StreamProvider.autoDispose<Membership>((ref) {
  final user = ref.watch(currentUserProvider);
  if (user == null) return Stream.value(Membership.none);
  return ref.watch(watchMembershipProvider).call(user.id);
});

/// Place dans la bibliothèque personnelle ; `null` tant que tout n'est pas connu.
final personalQuotaProvider = Provider.autoDispose<PersonalQuota?>((ref) {
  final membership = ref.watch(membershipProvider).value;
  final documents = ref.watch(myDocumentsProvider).value;
  if (membership == null || documents == null) return null;
  return PersonalQuota(
    plan: membership.activePlan(DateTime.now()),
    used: documents.where((document) => document.isPersonal).length,
  );
});

/// Lecture ponctuelle, juste avant d'enregistrer un document personnel.
Future<PersonalQuota> readPersonalQuota(WidgetRef ref) async {
  final documents = await ref.read(myDocumentsProvider.future);
  final membership = await ref.read(membershipProvider.future);
  return PersonalQuota(
    plan: membership.activePlan(DateTime.now()),
    used: documents.where((document) => document.isPersonal).length,
  );
}

/// Bibliothèque pleine : on explique, et on propose les offres.
Future<void> offerUpgrade(BuildContext context, PersonalQuota quota) async {
  final confirmed = await confirmAction(
    context,
    title: 'Bibliothèque personnelle pleine',
    message:
        'Vous gardez déjà ${quota.used} documents pour vous, le maximum de l’offre ${quota.plan.label}. Publiez celui-ci dans la bibliothèque, ou passez à une offre supérieure pour en garder davantage.',
    confirmLabel: 'Voir les offres',
  );
  if (confirmed && context.mounted) context.push(Routes.membership);
}
