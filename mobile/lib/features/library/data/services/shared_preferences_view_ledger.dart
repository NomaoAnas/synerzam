import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';

/// Registre des consultations tenu sur l'appareil, dans les préférences.
///
/// Une entrée par document : l'heure de la dernière vue comptée. Les entrées
/// plus vieilles que [retention] sont oubliées à chaque écriture.
class SharedPreferencesViewLedger implements ViewLedger {
  SharedPreferencesViewLedger(this._storage, {this.retention = const Duration(days: 2)});

  final SharedPreferences _storage;
  final Duration retention;

  static const _key = 'synerzam.viewedDocuments';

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
  Future<bool> countedSince(String documentKey, DateTime since) async {
    final at = _read()[documentKey];
    return at != null && at >= since.millisecondsSinceEpoch;
  }

  @override
  Future<void> record(String documentKey, DateTime at) async {
    final oldest = at.subtract(retention).millisecondsSinceEpoch;
    final entries = _read()..removeWhere((_, time) => time < oldest);
    entries[documentKey] = at.millisecondsSinceEpoch;
    await _storage.setString(_key, jsonEncode(entries));
  }
}
