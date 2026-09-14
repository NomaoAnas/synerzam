import 'package:flutter/material.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';

extension UserRoleLabels on UserRole {
  String get label => switch (this) {
        UserRole.teacher => 'Enseignant·e',
        UserRole.student => 'Étudiant·e',
        UserRole.pupil => 'Élève',
      };

  String get description => switch (this) {
        UserRole.teacher => 'Je partage mes cours, exercices et sujets.',
        UserRole.student => 'Université ou école supérieure.',
        UserRole.pupil => 'Collège ou lycée.',
      };

  IconData get icon => switch (this) {
        UserRole.teacher => Icons.co_present_outlined,
        UserRole.student => Icons.school_outlined,
        UserRole.pupil => Icons.backpack_outlined,
      };

  /// Niveaux proposés, comme sur le site. Un enseignant n'en a pas.
  List<(String, String)> get levels => switch (this) {
        UserRole.teacher => const [],
        UserRole.student => const [('licence', 'Licence'), ('master', 'Master'), ('doctorat', 'Doctorat')],
        UserRole.pupil => const [('college', 'Collège'), ('lycee', 'Lycée')],
      };
}

const genders = [('male', 'Homme'), ('female', 'Femme')];

String studyLevelLabel(String value) {
  for (final role in UserRole.values) {
    for (final (key, label) in role.levels) {
      if (key == value) return label;
    }
  }
  return value;
}
