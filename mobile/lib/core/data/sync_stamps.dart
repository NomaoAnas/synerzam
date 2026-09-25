import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// Heure de la dernière lecture complète d'une ressource sur le serveur.
///
/// Tant qu'elle est récente, les dépôts relisent la copie gardée sur
/// l'appareil plutôt que le serveur : relancer l'application ne coûte alors
/// aucune lecture facturée, même quand beaucoup d'utilisateurs l'ouvrent.
abstract interface class SyncStamps {
  DateTime? lastSync(String key);

  Future<void> markSynced(String key, DateTime at);

  Future<void> clear(String key);
}

/// Horodatages gardés dans les préférences : ils survivent au redémarrage.
/// Une seule entrée JSON ; celles de plus de [retention] sont oubliées à
/// chaque écriture, pour que le registre ne grossisse pas indéfiniment.
class SharedPreferencesSyncStamps implements SyncStamps {
  SharedPreferencesSyncStamps(this._storage, {this.retention = const Duration(days: 1)});

  final SharedPreferences _storage;
  final Duration retention;

  static const _key = 'synerzam.syncStamps';

  Map<String, int> _read() {
    final raw = _storage.getString(_key);
    if (raw == null) return {};
    try {
      return (jsonDecode(raw) as Map<String, dynamic>).map((key, value) => MapEntry(key, (value as num).toInt()));
    } catch (_) {
      return {};
    }
  }

  @override
  DateTime? lastSync(String key) {
    final millis = _read()[key];
    return millis == null ? null : DateTime.fromMillisecondsSinceEpoch(millis);
  }

  @override
  Future<void> markSynced(String key, DateTime at) async {
    final oldest = at.subtract(retention).millisecondsSinceEpoch;
    final stamps = _read()..removeWhere((_, time) => time < oldest);
    stamps[key] = at.millisecondsSinceEpoch;
    await _storage.setString(_key, jsonEncode(stamps));
  }

  @override
  Future<void> clear(String key) async {
    final stamps = _read();
    if (stamps.remove(key) != null) await _storage.setString(_key, jsonEncode(stamps));
  }
}

/// Horodatages en mémoire : oubliés à la fermeture. Pour les tests, ou
/// quand aucun stockage n'est disponible.
class MemorySyncStamps implements SyncStamps {
  final _stamps = <String, DateTime>{};

  @override
  DateTime? lastSync(String key) => _stamps[key];

  @override
  Future<void> markSynced(String key, DateTime at) async => _stamps[key] = at;

  @override
  Future<void> clear(String key) async => _stamps.remove(key);
}
