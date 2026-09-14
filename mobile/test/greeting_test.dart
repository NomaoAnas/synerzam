import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/library/presentation/greeting.dart';

void main() {
  test('le mot d’accueil suit le moment de la journée', () {
    expect(greetingFor(DateTime(2026, 9, 14, 8), firstName: 'Awa').salutation, 'Bonjour Awa');
    expect(greetingFor(DateTime(2026, 9, 14, 12, 30)).salutation, 'Bon appétit');
    expect(greetingFor(DateTime(2026, 9, 14, 15)).salutation, 'Bon après-midi');
    expect(greetingFor(DateTime(2026, 9, 14, 20), firstName: 'Awa').salutation, 'Bonsoir Awa');
    expect(greetingFor(DateTime(2026, 9, 14, 2)).salutation, 'Encore debout ?');
    expect(greetingFor(DateTime(2026, 9, 14, 23, 30), firstName: ' ').salutation, 'Encore debout ?');
  });

  test('la phrase reste la même toute la journée et change le lendemain', () {
    final morning = greetingFor(DateTime(2026, 9, 14, 7));
    expect(greetingFor(DateTime(2026, 9, 14, 10)).message, morning.message);
    expect(greetingFor(DateTime(2026, 9, 15, 7)).message, isNot(morning.message));
  });
}
