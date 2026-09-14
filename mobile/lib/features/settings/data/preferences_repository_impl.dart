import 'package:synerzam/features/settings/domain/preferences.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Réglages conservés sur l'appareil.
class PreferencesRepositoryImpl implements PreferencesRepository {
  PreferencesRepositoryImpl(this._storage);

  final SharedPreferences _storage;

  static const _themeKey = 'synerzam.themeMode';

  @override
  Future<AppPreferences> load() async {
    final theme = _storage.getString(_themeKey);
    return AppPreferences(
      themeMode: AppThemeMode.values.firstWhere((mode) => mode.name == theme, orElse: () => AppThemeMode.system),
    );
  }

  @override
  Future<void> save(AppPreferences preferences) async {
    await _storage.setString(_themeKey, preferences.themeMode.name);
  }
}
