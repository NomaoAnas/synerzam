import 'package:flutter/material.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/core/i18n/i18n.dart';

extension UserRoleLabels on UserRole {
  String get label => switch (this) {
        UserRole.teacher => t('Enseignant·e'),
        UserRole.student => t('Étudiant·e'),
        UserRole.pupil => t('Élève'),
      };

  String get description => switch (this) {
        UserRole.teacher => t('Je partage mes cours, exercices et sujets.'),
        UserRole.student => t('Université ou école supérieure.'),
        UserRole.pupil => t('Collège ou lycée.'),
      };

  IconData get icon => switch (this) {
        UserRole.teacher => Icons.co_present_outlined,
        UserRole.student => Icons.school_outlined,
        UserRole.pupil => Icons.backpack_outlined,
      };

  /// Niveaux proposés, comme sur le site. Un enseignant n'en a pas.
  List<(String, String)> get levels => switch (this) {
        UserRole.teacher => const [],
        UserRole.student => [('licence', t('Licence')), ('master', t('Master')), ('doctorat', t('Doctorat'))],
        UserRole.pupil => [('college', t('Collège')), ('lycee', t('Lycée'))],
      };
}

List<(String, String)> get genders => [('male', t('Homme')), ('female', t('Femme'))];

String studyLevelLabel(String value) {
  for (final role in UserRole.values) {
    for (final (key, label) in role.levels) {
      if (key == value) return label;
    }
  }
  return value;
}
