/// Mot d'accueil de l'écran d'accueil, selon le moment de la journée.
///
/// Quelques phrases par moment, qui tournent d'un jour à l'autre : l'accueil
/// change sans devenir aléatoire à chaque ouverture.
class Greeting {
  const Greeting({required this.salutation, required this.message});

  /// « Bonjour Awa », « Bonsoir »…
  final String salutation;

  /// Une phrase qui donne envie d'ouvrir un document, et si possible sourire.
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
    'Prêt à réviser ? Le cerveau est tout frais.',
    'Un café, une fiche, et la journée démarre bien.',
    'Le matin, tout rentre plus vite. On en profite ?',
  ],
  DayMoment.noon: [
    'Une petite fiche entre deux bouchées ?',
    'Pause de midi : cinq minutes de révision, promis.',
    'Le ventre plein, on remplit aussi la tête ?',
  ],
  DayMoment.afternoon: [
    'Le coup de barre de 15 h ? Un exercice le chasse.',
    'Encore un petit effort, ça rentre !',
    'Un sujet corrigé, et le goûter est mérité.',
  ],
  DayMoment.evening: [
    'Prêt à réviser ?',
    'Une dernière révision avant le dîner ?',
    'Relire ce soir, c’est retenir demain.',
  ],
  DayMoment.night: [
    'Les chouettes révisent aussi… mais pas trop tard !',
    'Une page, et au lit. Promis ?',
    'La nuit porte conseil, les fiches aussi.',
  ],
};

Greeting greetingFor(DateTime now, {String? firstName}) {
  final name = firstName?.trim() ?? '';
  final moment = dayMomentOf(now);
  final salutation = switch (moment) {
    DayMoment.morning => name.isEmpty ? 'Bonjour' : 'Bonjour $name',
    DayMoment.noon => name.isEmpty ? 'Bon appétit' : 'Bon appétit, $name',
    DayMoment.afternoon => name.isEmpty ? 'Bon après-midi' : 'Bon après-midi, $name',
    DayMoment.evening => name.isEmpty ? 'Bonsoir' : 'Bonsoir $name',
    DayMoment.night => name.isEmpty ? 'Encore debout ?' : 'Encore debout, $name ?',
  };
  final messages = _messages[moment]!;
  final day = DateTime(now.year, now.month, now.day).difference(DateTime(now.year)).inDays;
  return Greeting(salutation: salutation, message: messages[day % messages.length]);
}
