import 'package:synerzam/core/i18n/i18n.dart';

/// Réglages d'affichage, propres à l'appareil.
enum AppThemeMode { system, light, dark }

/// La couleur n'est pas un réglage : c'est celle du logo, partout.
class AppPreferences {
  const AppPreferences({this.themeMode = AppThemeMode.system, this.language});

  final AppThemeMode themeMode;

  /// Langue choisie ; `null` suit la langue du téléphone.
  final AppLanguage? language;

  /// Langue réellement affichée.
  AppLanguage get effectiveLanguage => language ?? deviceLanguage();

  AppPreferences copyWith({AppThemeMode? themeMode, AppLanguage? language}) =>
      AppPreferences(themeMode: themeMode ?? this.themeMode, language: language ?? this.language);
}

abstract interface class PreferencesRepository {
  Future<AppPreferences> load();

  Future<void> save(AppPreferences preferences);
}
