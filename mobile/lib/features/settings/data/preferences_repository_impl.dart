import 'package:rabanet/features/settings/domain/preferences.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Réglages conservés sur l'appareil.
class PreferencesRepositoryImpl implements PreferencesRepository {
  PreferencesRepositoryImpl(this._storage);

  final SharedPreferences _storage;

  static const _themeKey = 'rabanet.themeMode';
  static const _accentKey = 'rabanet.accent';

  @override
  Future<AppPreferences> load() async {
    final theme = _storage.getString(_themeKey);
    return AppPreferences(
      themeMode: AppThemeMode.values.firstWhere((mode) => mode.name == theme, orElse: () => AppThemeMode.system),
      accentId: _storage.getString(_accentKey) ?? const AppPreferences().accentId,
    );
  }

  @override
  Future<void> save(AppPreferences preferences) async {
    await _storage.setString(_themeKey, preferences.themeMode.name);
    await _storage.setString(_accentKey, preferences.accentId);
  }
}
