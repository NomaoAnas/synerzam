import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/domain/repositories/auth_repository.dart';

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
    if (!_email.hasMatch(email.trim())) throw const ValidationFailure('Adresse email invalide');
    if (password.isEmpty) throw const ValidationFailure('Saisissez votre mot de passe');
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
    if (!_email.hasMatch(data.email.trim())) throw const ValidationFailure('Adresse email invalide');
    if (data.password.length < 6) throw const ValidationFailure('Le mot de passe doit contenir au moins 6 caractères');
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
    if (!_email.hasMatch(email.trim())) throw const ValidationFailure('Adresse email invalide');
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
  if (profile.firstName.trim().isEmpty) throw const ValidationFailure('Indiquez votre prénom');
  if (profile.lastName.trim().isEmpty) throw const ValidationFailure('Indiquez votre nom');
  if (profile.gender.isEmpty) throw const ValidationFailure('Sélectionnez votre genre');
  if (profile.role != UserRole.teacher && profile.studyLevel.isEmpty) {
    throw const ValidationFailure('Sélectionnez votre niveau');
  }
}
