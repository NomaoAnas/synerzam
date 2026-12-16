import 'package:synerzam/features/auth/domain/entities/app_user.dart';

/// Source distante de l'authentification et des profils.
///
/// Firebase aujourd'hui ; un autre fournisseur d'identité demain n'aurait qu'à
/// implémenter ce contrat.
abstract interface class AuthRemoteDataSource {
  Stream<AuthSession> sessionChanges();

  Future<void> signInWithEmail(String email, String password);

  Future<AuthSession> signInWithGoogle();

  Future<void> register(RegistrationData data);

  Future<void> completeProfile(ProfileData data);

  Future<void> sendPasswordReset(String email);

  Future<void> sendEmailVerification();

  Future<void> refreshEmailVerification();

  Future<void> signOut();

  Future<AppUser?> fetchUser(String id);
}
