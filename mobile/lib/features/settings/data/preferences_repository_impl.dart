import 'package:synerzam/core/i18n/i18n.dart';
import 'package:synerzam/features/settings/domain/preferences.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Réglages conservés sur l'appareil.
class PreferencesRepositoryImpl implements PreferencesRepository {
  PreferencesRepositoryImpl(this._storage);

  final SharedPreferences _storage;

  static const _themeKey = 'synerzam.themeMode';
  static const _languageKey = 'synerzam.language';

  @override
  Future<AppPreferences> load() async {
    final theme = _storage.getString(_themeKey);
    final language = _storage.getString(_languageKey);
    return AppPreferences(
      themeMode: AppThemeMode.values.firstWhere((mode) => mode.name == theme, orElse: () => AppThemeMode.system),
      language: AppLanguage.values.where((value) => value.name == language).firstOrNull,
    );
  }

  @override
  Future<void> save(AppPreferences preferences) async {
    await _storage.setString(_themeKey, preferences.themeMode.name);
    final language = preferences.language;
    if (language != null) await _storage.setString(_languageKey, language.name);
  }
}
