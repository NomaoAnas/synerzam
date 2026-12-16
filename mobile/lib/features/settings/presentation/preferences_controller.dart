import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/i18n/i18n.dart';
import 'package:synerzam/features/settings/domain/preferences.dart';

/// Réglages lus au lancement, avant le premier affichage : pas de flash de
/// thème. Fourni par `main()`.
final initialPreferencesProvider = Provider<AppPreferences>((ref) => const AppPreferences());

class PreferencesController extends Notifier<AppPreferences> {
  @override
  AppPreferences build() => ref.read(initialPreferencesProvider);

  void setThemeMode(AppThemeMode mode) => _update(state.copyWith(themeMode: mode));

  /// Les textes sont traduits à la construction : tous les écrans ouverts se
  /// reconstruisent, sans perdre la page en cours.
  void setLanguage(AppLanguage language) {
    setCurrentLanguage(language);
    _update(state.copyWith(language: language));
    WidgetsBinding.instance.addPostFrameCallback((_) => WidgetsBinding.instance.reassembleApplication());
  }

  void _update(AppPreferences next) {
    state = next;
    ref.read(preferencesRepositoryProvider).save(next);
  }
}

final preferencesProvider = NotifierProvider<PreferencesController, AppPreferences>(PreferencesController.new);

extension AppThemeModeMaterial on AppThemeMode {
  ThemeMode get material => switch (this) {
        AppThemeMode.system => ThemeMode.system,
        AppThemeMode.light => ThemeMode.light,
        AppThemeMode.dark => ThemeMode.dark,
      };

  String get label => switch (this) {
        AppThemeMode.system => t('Automatique'),
        AppThemeMode.light => t('Clair'),
        AppThemeMode.dark => t('Sombre'),
      };

  IconData get icon => switch (this) {
        AppThemeMode.system => Icons.brightness_auto_outlined,
        AppThemeMode.light => Icons.light_mode_outlined,
        AppThemeMode.dark => Icons.dark_mode_outlined,
      };
}

extension AppLanguageLabel on AppLanguage {
  /// Chaque langue s'écrit dans sa propre langue : on la reconnaît toujours.
  String get label => switch (this) {
        AppLanguage.fr => 'Français',
        AppLanguage.en => 'English',
      };
}
