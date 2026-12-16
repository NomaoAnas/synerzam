import 'package:synerzam/core/utils/text.dart';

enum UserRole {
  teacher,
  student,
  pupil;

  /// Les comptes créés avant correction du site portent les valeurs françaises.
  static UserRole fromValue(String? value) => switch (value) {
        'teacher' || 'enseignant' => UserRole.teacher,
        'pupil' || 'eleve' => UserRole.pupil,
        _ => UserRole.student,
      };
}

class AppUser {
  const AppUser({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.role,
    this.studyLevel = '',
    this.gender = '',
    this.avatarUrl,
    this.createdAt,
  });

  final String id;
  final String email;
  final String firstName;
  final String lastName;
  final UserRole role;
  final String studyLevel;
  final String gender;
  final String? avatarUrl;
  final DateTime? createdAt;

  String get fullName => '$firstName $lastName'.trim();
  String get initials => initialsOf(fullName);
}

/// État de la session.
sealed class AuthSession {
  const AuthSession();
}

final class SignedOut extends AuthSession {
  const SignedOut();
}

/// Compte Google tout juste relié : le profil SynerZam reste à compléter.
final class ProfileRequired extends AuthSession {
  const ProfileRequired({required this.email, this.firstName = '', this.lastName = ''});

  final String email;
  final String firstName;
  final String lastName;
}

final class SignedIn extends AuthSession {
  const SignedIn(this.user, {this.emailVerified = true});

  final AppUser user;

  /// Faux pour un compte créé par email tant que le lien de confirmation n'a
  /// pas été ouvert : comme sur le site, publier attend la confirmation.
  final bool emailVerified;
}

/// Informations de profil saisies à l'inscription.
class ProfileData {
  const ProfileData({
    required this.role,
    required this.firstName,
    required this.lastName,
    required this.gender,
    this.studyLevel = '',
  });

  final UserRole role;
  final String firstName;
  final String lastName;
  final String gender;
  final String studyLevel;
}

class RegistrationData {
  const RegistrationData({required this.email, required this.password, required this.profile});

  final String email;
  final String password;
  final ProfileData profile;
}
