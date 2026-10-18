import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/features/library/data/services/shared_preferences_history.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/providers/history_providers.dart';

import 'support/fixtures.dart';

void main() {
  late SharedPreferences storage;

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    storage = await SharedPreferences.getInstance();
  });

  test('le document lu en dernier passe en tête, sans doublon', () async {
    final history = SharedPreferencesReadingHistory(storage, max: 3);
    await history.record('course:a');
    await history.record('exam:b');
    await history.record('course:a');
    expect(history.recent(), ['course:a', 'exam:b']);
  });

  test('l’historique est borné : les plus anciens sont oubliés', () async {
    final history = SharedPreferencesReadingHistory(storage, max: 3);
    for (final key in ['a', 'b', 'c', 'd']) {
      await history.record('course:$key');
    }
    expect(history.recent(), ['course:d', 'course:c', 'course:b']);
  });

  test('recherches : la casse ne crée pas de doublon, une lettre seule n’est pas gardée', () async {
    final searches = SharedPreferencesSearchHistory(storage);
    await searches.record('Bac 2025');
    await searches.record('x');
    await searches.record('bac 2025');
    expect(searches.recent(), ['bac 2025']);
    await searches.remove('bac 2025');
    expect(searches.recent(), isEmpty);
  });

  test('un document retiré du fonds disparaît de « Reprendre la lecture »', () {
    final library = [doc('a'), doc('b', kind: DocumentKind.exam)];
    final recent = recentDocuments(library, ['exam:b', 'course:supprime', 'course:a']);
    expect(recent.map((document) => document.id), ['b', 'a']);
  });
}
