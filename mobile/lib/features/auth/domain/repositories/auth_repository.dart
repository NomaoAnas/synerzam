import 'package:synerzam/features/auth/domain/entities/app_user.dart';

/// Authentification et profil de l'utilisateur connecté.
abstract interface class AuthRepository {
  /// Session courante, puis chacun de ses changements.
  Stream<AuthSession> watchSession();

  Future<void> signInWithEmail({required String email, required String password});

  /// Renvoie [ProfileRequired] pour un compte Google encore inconnu du site.
  Future<AuthSession> signInWithGoogle();

  Future<void> register(RegistrationData data);

  /// Termine l'inscription d'un compte Google.
  Future<void> completeProfile(ProfileData data);

  Future<void> sendPasswordReset(String email);

  Future<void> signOut();
}

/// Profils publics des membres.
abstract interface class UserRepository {
  Future<AppUser?> getUser(String id);
}
