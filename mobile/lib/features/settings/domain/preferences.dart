/// Réglages d'affichage, propres à l'appareil.
enum AppThemeMode { system, light, dark }

class AppPreferences {
  const AppPreferences({this.themeMode = AppThemeMode.system, this.accentId = 'ocean'});

  final AppThemeMode themeMode;

  /// Couleur d'accent choisie parmi celles proposées par l'interface.
  final String accentId;

  AppPreferences copyWith({AppThemeMode? themeMode, String? accentId}) =>
      AppPreferences(themeMode: themeMode ?? this.themeMode, accentId: accentId ?? this.accentId);
}

abstract interface class PreferencesRepository {
  Future<AppPreferences> load();

  Future<void> save(AppPreferences preferences);
}
