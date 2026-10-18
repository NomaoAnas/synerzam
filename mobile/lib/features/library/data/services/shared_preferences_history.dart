import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/features/library/domain/repositories/history.dart';

/// Liste ordonnée et bornée, gardée dans les préférences : l'élément le plus
/// récent passe en tête, un doublon remonte au lieu de se répéter.
class _RecentList {
  _RecentList(this._storage, this._key, this._max);

  final SharedPreferences _storage;
  final String _key;
  final int _max;

  List<String> read() => _storage.getStringList(_key) ?? const [];

  Future<void> push(String value, {bool caseInsensitive = false}) {
    bool same(String other) => caseInsensitive ? other.toLowerCase() == value.toLowerCase() : other == value;
    final next = [value, ...read().where((item) => !same(item))].take(_max).toList();
    return _storage.setStringList(_key, next);
  }

  Future<void> remove(String value) => _storage.setStringList(_key, read().where((item) => item != value).toList());

  Future<void> clear() => _storage.remove(_key);
}

class SharedPreferencesReadingHistory implements ReadingHistory {
  SharedPreferencesReadingHistory(SharedPreferences storage, {int max = 20})
      : _list = _RecentList(storage, 'synerzam.readingHistory', max);

  final _RecentList _list;

  @override
  List<String> recent() => _list.read();

  @override
  Future<void> record(String documentKey) => _list.push(documentKey);

  @override
  Future<void> clear() => _list.clear();
}

class SharedPreferencesSearchHistory implements SearchHistory {
  SharedPreferencesSearchHistory(SharedPreferences storage, {int max = 8})
      : _list = _RecentList(storage, 'synerzam.searchHistory', max);

  final _RecentList _list;

  @override
  List<String> recent() => _list.read();

  /// Les mots trop courts (une lettre tapée par erreur) ne sont pas gardés.
  @override
  Future<void> record(String term) async {
    final clean = term.trim();
    if (clean.length < 2) return;
    await _list.push(clean, caseInsensitive: true);
  }

  @override
  Future<void> remove(String term) => _list.remove(term);

  @override
  Future<void> clear() => _list.clear();
}
