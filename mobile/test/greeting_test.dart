import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/library/presentation/greeting.dart';

void main() {
  test('le mot d’accueil suit le moment de la journée', () {
    expect(greetingFor(DateTime(2026, 9, 14, 8), firstName: 'Awa').salutation, 'Bonjour Awa');
    expect(greetingFor(DateTime(2026, 9, 14, 12, 30)).salutation, 'Bonjour');
    expect(greetingFor(DateTime(2026, 9, 14, 15)).salutation, 'Bon après-midi');
    expect(greetingFor(DateTime(2026, 9, 14, 15), firstName: 'Awa').salutation, 'Bon après-midi, Awa');
    expect(greetingFor(DateTime(2026, 9, 14, 20), firstName: 'Awa').salutation, 'Bonsoir Awa');
    expect(greetingFor(DateTime(2026, 9, 14, 2)).salutation, 'Bonsoir');
    expect(greetingFor(DateTime(2026, 9, 14, 23, 30), firstName: ' ').salutation, 'Bonsoir');
  });

  test('la voix est celle d’une bibliothèque : ni repas, ni fatigue', () {
    for (var hour = 0; hour < 24; hour++) {
      for (var day = 1; day <= 3; day++) {
        final greeting = greetingFor(DateTime(2026, 9, day, hour));
        final text = '${greeting.salutation} ${greeting.message}'.toLowerCase();
        for (final word in ['appétit', 'ventre', 'goûter', 'café', 'coup de barre', 'debout', 'dîner']) {
          expect(text, isNot(contains(word)), reason: '« $word » à $hour h');
        }
      }
    }
  });

  test('la phrase reste la même toute la journée et change le lendemain', () {
    final morning = greetingFor(DateTime(2026, 9, 14, 7));
    expect(greetingFor(DateTime(2026, 9, 14, 10)).message, morning.message);
    expect(greetingFor(DateTime(2026, 9, 15, 7)).message, isNot(morning.message));
  });
}
