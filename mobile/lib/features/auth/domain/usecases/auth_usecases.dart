import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/domain/repositories/auth_repository.dart';
import 'package:synerzam/core/i18n/i18n.dart';

final _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

class WatchSession {
  const WatchSession(this._auth);
  final AuthRepository _auth;

  Stream<AuthSession> call() => _auth.watchSession();
}

class SignInWithEmail {
  const SignInWithEmail(this._auth);
  final AuthRepository _auth;

  Future<void> call({required String email, required String password}) {
    if (!_email.hasMatch(email.trim())) throw ValidationFailure(t('Adresse email invalide'));
    if (password.isEmpty) throw ValidationFailure(t('Saisissez votre mot de passe'));
    return _auth.signInWithEmail(email: email.trim(), password: password);
  }
}

class SignInWithGoogle {
  const SignInWithGoogle(this._auth);
  final AuthRepository _auth;

  Future<AuthSession> call() => _auth.signInWithGoogle();
}

class Register {
  const Register(this._auth);
  final AuthRepository _auth;

  Future<void> call(RegistrationData data) {
    if (!_email.hasMatch(data.email.trim())) throw ValidationFailure(t('Adresse email invalide'));
    if (data.password.length < 6) throw ValidationFailure(t('Le mot de passe doit contenir au moins 6 caractères'));
    _checkProfile(data.profile);
    return _auth.register(
      RegistrationData(email: data.email.trim(), password: data.password, profile: data.profile),
    );
  }
}

class CompleteProfile {
  const CompleteProfile(this._auth);
  final AuthRepository _auth;

  Future<void> call(ProfileData data) {
    _checkProfile(data);
    return _auth.completeProfile(data);
  }
}

class SendPasswordReset {
  const SendPasswordReset(this._auth);
  final AuthRepository _auth;

  Future<void> call(String email) {
    if (!_email.hasMatch(email.trim())) throw ValidationFailure(t('Adresse email invalide'));
    return _auth.sendPasswordReset(email.trim());
  }
}

class SendEmailVerification {
  const SendEmailVerification(this._auth);
  final AuthRepository _auth;

  Future<void> call() => _auth.sendEmailVerification();
}

class RefreshEmailVerification {
  const RefreshEmailVerification(this._auth);
  final AuthRepository _auth;

  Future<void> call() => _auth.refreshEmailVerification();
}

class SignOut {
  const SignOut(this._auth);
  final AuthRepository _auth;

  Future<void> call() => _auth.signOut();
}

class GetUserProfile {
  const GetUserProfile(this._users);
  final UserRepository _users;

  Future<AppUser?> call(String id) => _users.getUser(id);
}

void _checkProfile(ProfileData profile) {
  if (profile.firstName.trim().isEmpty) throw ValidationFailure(t('Indiquez votre prénom'));
  if (profile.lastName.trim().isEmpty) throw ValidationFailure(t('Indiquez votre nom'));
  if (profile.gender.isEmpty) throw ValidationFailure(t('Sélectionnez votre genre'));
  if (profile.role != UserRole.teacher && profile.studyLevel.isEmpty) {
    throw ValidationFailure(t('Sélectionnez votre niveau'));
  }
}
