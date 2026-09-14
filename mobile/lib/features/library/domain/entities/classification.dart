/// Classement des documents : famille, matière, format, épreuve, ouvrage.
///
/// Les valeurs techniques (`name`) sont celles stockées en base ; les libellés
/// affichés relèvent de la présentation.
library;

/// Famille d'un document.
///
/// Cours et ouvrages vivent dans une même collection, exercices et sujets dans
/// une autre : un sujet est un exercice marqué comme tel, un ouvrage un
/// document de la collection des cours marqué comme tel. Le domaine ne connaît
/// que ces quatre familles, pas la façon dont elles sont rangées.
enum DocumentKind {
  course,
  exercise,
  exam,

  /// Livres, manuels, dictionnaires, œuvres, mémoires, modèles…
  book;

  /// Seuls les exercices et les sujets ont une correction.
  bool get supportsCorrection => this == DocumentKind.exercise || this == DocumentKind.exam;
}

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

/// Types d'ouvrage. « Autre » accueille tout ce qui n'entre nulle part ailleurs.
enum BookType {
  /// Livres et manuels.
  livre,

  /// Dictionnaires, lexiques, encyclopédies.
  dictionnaire,

  /// Romans et œuvres : littérature, œuvres au programme, poésie, théâtre.
  oeuvre,

  /// Mémoires, thèses, rapports, exposés.
  memoire,

  /// Modèles : lettres types, plans et structures exemplaires.
  modele,

  autre;

  static BookType fromValue(String? value) =>
      BookType.values.firstWhere((type) => type.name == value, orElse: () => BookType.autre);
}

class BookInfo {
  const BookInfo({required this.type, this.author, this.publisher, this.year});

  final BookType type;

  /// Auteur de l'ouvrage, distinct de la personne qui le dépose.
  final String? author;
  final String? publisher;
  final int? year;
}
