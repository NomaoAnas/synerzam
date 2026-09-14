/// Réglages d'affichage, propres à l'appareil.
enum AppThemeMode { system, light, dark }

/// La couleur n'est pas un réglage : c'est celle du logo, partout.
class AppPreferences {
  const AppPreferences({this.themeMode = AppThemeMode.system});

  final AppThemeMode themeMode;

  AppPreferences copyWith({AppThemeMode? themeMode}) => AppPreferences(themeMode: themeMode ?? this.themeMode);
}

abstract interface class PreferencesRepository {
  Future<AppPreferences> load();

  Future<void> save(AppPreferences preferences);
}
