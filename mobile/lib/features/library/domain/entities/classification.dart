/// Classement des documents : famille, matière, format, épreuve.
///
/// Les valeurs techniques (`name`) sont celles stockées en base ; les libellés
/// affichés relèvent de la présentation.
library;

/// Famille d'un document. Cours et exercices vivent dans deux collections, et
/// un sujet est un exercice marqué comme tel : le domaine ne connaît que ces
/// trois familles, pas la façon dont elles sont rangées.
enum DocumentKind { course, exercise, exam }

enum Discipline {
  mathematique,
  physique,
  chimie,
  biologie,
  histoire,
  geographie,
  francais,
  anglais,
  philosophie,
  informatique,
  autre;

  static Discipline fromValue(String? value) =>
      Discipline.values.firstWhere((discipline) => discipline.name == value, orElse: () => Discipline.autre);
}

enum DocumentFormat {
  pdf,
  document,
  video,
  image,
  audio,
  link;

  static DocumentFormat fromValue(String? value) =>
      DocumentFormat.values.firstWhere((format) => format.name == value, orElse: () => DocumentFormat.document);
}

/// Diffusion d'un document.
enum DocumentVisibility {
  /// Dans les listes, pour tout le monde.
  public,

  /// Absent des listes ; s'ouvre avec un code d'accès.
  private,

  /// Bibliothèque personnelle : visible par son auteur seul. Les règles de la
  /// base le protègent, pas seulement l'interface.
  personal;

  /// Visibilités qu'un autre que l'auteur peut lire.
  static const shared = [DocumentVisibility.public, DocumentVisibility.private];

  static DocumentVisibility fromValue(String? value) => switch (value) {
        'private' => DocumentVisibility.private,
        'personal' => DocumentVisibility.personal,
        _ => DocumentVisibility.public,
      };
}

/// Types d'épreuve d'un sujet : devoirs, interrogations, examens, concours, bac.
enum ExamType {
  bac,
  brevet,
  concours,
  examen,
  devoir,
  interrogation;

  static ExamType fromValue(String? value) =>
      ExamType.values.firstWhere((type) => type.name == value, orElse: () => ExamType.examen);
}

/// Sessions proposées au dépôt d'un sujet ; stockées telles quelles.
const examSessions = ['Session principale', 'Session de contrôle', 'Rattrapage'];

class ExamInfo {
  const ExamInfo({required this.type, required this.year, this.session, this.track});

  final ExamType type;
  final int year;

  /// « Session principale », « Session de contrôle »…
  final String? session;

  /// Section ou série : « Sciences expérimentales »…
  final String? track;
}
