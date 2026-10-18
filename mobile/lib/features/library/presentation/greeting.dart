/// Mot d'accueil de l'écran d'accueil, selon le moment de la journée.
///
/// La voix est celle d'une bibliothèque : posée, tournée vers les rayons, la
/// lecture et ce que l'on vient y chercher. Quelques phrases par moment, qui
/// tournent d'un jour à l'autre : l'accueil change sans devenir aléatoire à
/// chaque ouverture.
class Greeting {
  const Greeting({required this.salutation, required this.message});

  /// « Bonjour Awa », « Bonsoir »…
  final String salutation;

  /// Une phrase d'accueil, comme celle d'un bibliothécaire à l'entrée.
  final String message;
}

enum DayMoment { morning, noon, afternoon, evening, night }

DayMoment dayMomentOf(DateTime time) => switch (time.hour) {
      >= 5 && < 11 => DayMoment.morning,
      >= 11 && < 14 => DayMoment.noon,
      >= 14 && < 18 => DayMoment.afternoon,
      >= 18 && < 22 => DayMoment.evening,
      _ => DayMoment.night,
    };

const _messages = {
  DayMoment.morning: [
    'La bibliothèque est ouverte. Que cherchez-vous aujourd’hui ?',
    'De nouveaux documents ont rejoint les rayons.',
    'Un chapitre à revoir ? Il vous attend sur un rayon.',
  ],
  DayMoment.noon: [
    'Une page entre deux cours ? Les rayons sont à vous.',
    'Cours, exercices, sujets : tout est rangé par matière.',
    'Le bon document est souvent à une recherche près.',
  ],
  DayMoment.afternoon: [
    'Trouvez le sujet qui ressemble à votre prochain examen.',
    'Les corrigés sont rangés juste à côté de leurs sujets.',
    'Chaque document a été partagé par un enseignant ou un élève.',
  ],
  DayMoment.evening: [
    'Une dernière lecture avant de refermer les livres ?',
    'Relire ce soir, c’est retenir demain.',
    'Les sujets corrigés vous attendent au rayon Sujets.',
  ],
  DayMoment.night: [
    'La bibliothèque ne ferme jamais. Bonne lecture.',
    'Une page avant de dormir ? Choisissez-la sans vous presser.',
    'Tout le fonds reste à portée de main, même tard.',
  ],
};

Greeting greetingFor(DateTime now, {String? firstName}) {
  final name = firstName?.trim() ?? '';
  final moment = dayMomentOf(now);
  // Une salutation simple, comme à l'accueil d'une bibliothèque.
  final word = switch (moment) {
    DayMoment.morning || DayMoment.noon => 'Bonjour',
    DayMoment.afternoon => 'Bon après-midi',
    DayMoment.evening || DayMoment.night => 'Bonsoir',
  };
  final salutation = name.isEmpty ? word : (moment == DayMoment.afternoon ? '$word, $name' : '$word $name');
  final messages = _messages[moment]!;
  final day = DateTime(now.year, now.month, now.day).difference(DateTime(now.year)).inDays;
  return Greeting(salutation: salutation, message: messages[day % messages.length]);
}
