import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:rabanet/app/di.dart';
import 'package:rabanet/features/auth/domain/entities/app_user.dart';

/// Session en cours, tenue à jour en continu.
final sessionProvider = StreamProvider<AuthSession>((ref) => ref.watch(watchSessionProvider).call());

/// Utilisateur connecté, ou `null`.
final currentUserProvider = Provider<AppUser?>((ref) {
  return switch (ref.watch(sessionProvider).value) {
    SignedIn(:final user) => user,
    _ => null,
  };
});

/// Profil public d'un auteur.
final authorProfileProvider = FutureProvider.autoDispose.family<AppUser?, String>(
  (ref, id) => ref.watch(getUserProfileProvider).call(id),
);
