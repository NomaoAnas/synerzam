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

  /// Renvoie le lien de confirmation de l'adresse email.
  Future<void> sendEmailVerification();

  /// Relit l'état du compte : la session est republiée si l'adresse vient
  /// d'être confirmée.
  Future<void> refreshEmailVerification();

  Future<void> signOut();
}

/// Profils publics des membres.
abstract interface class UserRepository {
  Future<AppUser?> getUser(String id);
}
