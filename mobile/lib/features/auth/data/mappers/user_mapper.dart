import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';

/// Profils de la collection `users`, sous la forme du site.
class UserMapper {
  const UserMapper._();

  static AppUser fromFirestore(String id, Map<String, dynamic> data) => AppUser(
        id: id,
        email: _string(data['email']),
        firstName: _string(data['firstName']),
        lastName: _string(data['lastName']),
        role: UserRole.fromValue(data['role'] as String?),
        studyLevel: _string(data['studyLevel']),
        gender: _string(data['gender']),
        avatarUrl: _string(data['avatar']).isEmpty ? null : data['avatar'] as String,
        createdAt: switch (data['createdAt']) {
          Timestamp() => (data['createdAt'] as Timestamp).toDate(),
          String() => DateTime.tryParse(data['createdAt'] as String),
          _ => null,
        },
      );

  /// Document créé à l'inscription. La date de naissance n'est plus demandée,
  /// mais le champ reste présent, vide, comme sur le site.
  static Map<String, dynamic> newProfile({required String id, required String email, required ProfileData profile}) => {
        'id': id,
        'email': email,
        'firstName': profile.firstName.trim(),
        'lastName': profile.lastName.trim(),
        'gender': profile.gender,
        'dateOfBirth': '',
        'studyLevel': profile.studyLevel,
        'role': profile.role.name,
        'createdAt': DateTime.now().toUtc().toIso8601String(),
      };

  static String _string(Object? value) => value is String ? value : '';
}
