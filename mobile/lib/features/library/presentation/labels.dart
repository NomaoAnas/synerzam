import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_colors.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';

/// Libellés, icônes et couleurs du classement : ce que l'écran affiche.
/// Le domaine, lui, ne manipule que les valeurs.

extension DisciplineLabels on Discipline {
  String get label => switch (this) {
        Discipline.mathematique => 'Mathématiques',
        Discipline.physique => 'Physique',
        Discipline.chimie => 'Chimie',
        Discipline.biologie => 'Biologie',
        Discipline.histoire => 'Histoire',
        Discipline.geographie => 'Géographie',
        Discipline.francais => 'Français',
        Discipline.anglais => 'Anglais',
        Discipline.philosophie => 'Philosophie',
        Discipline.informatique => 'Informatique',
        Discipline.autre => 'Autre',
      };

  IconData get icon => switch (this) {
        Discipline.mathematique => Icons.functions_rounded,
        Discipline.physique => Icons.bolt_rounded,
        Discipline.chimie => Icons.science_outlined,
        Discipline.biologie => Icons.eco_outlined,
        Discipline.histoire => Icons.account_balance_outlined,
        Discipline.geographie => Icons.public_rounded,
        Discipline.francais => Icons.menu_book_outlined,
        Discipline.anglais => Icons.translate_rounded,
        Discipline.philosophie => Icons.psychology_outlined,
        Discipline.informatique => Icons.terminal_rounded,
        Discipline.autre => Icons.category_outlined,
      };

  /// Teinte de la matière, reprise du site ; éclaircie en thème sombre.
  Color colorFor(Brightness brightness) {
    final (h, s, l) = switch (this) {
      Discipline.mathematique => (16.0, 58.0, 44.0),
      Discipline.physique => (212.0, 38.0, 40.0),
      Discipline.chimie => (94.0, 32.0, 32.0),
      Discipline.biologie => (158.0, 34.0, 32.0),
      Discipline.histoire => (38.0, 62.0, 35.0),
      Discipline.geographie => (188.0, 42.0, 32.0),
      Discipline.francais => (344.0, 40.0, 40.0),
      Discipline.anglais => (252.0, 32.0, 46.0),
      Discipline.philosophie => (28.0, 14.0, 38.0),
      Discipline.informatique => (202.0, 44.0, 36.0),
      Discipline.autre => (30.0, 16.0, 43.0),
    };
    return brightness == Brightness.dark ? hsl(h, (s + 12).clamp(0, 100), l + 24) : hsl(h, s, l);
  }
}

extension BookTypeLabels on BookType {
  String get label => switch (this) {
        BookType.livre => 'Livre ou manuel',
        BookType.dictionnaire => 'Dictionnaire',
        BookType.oeuvre => 'Roman ou œuvre',
        BookType.memoire => 'Mémoire ou rapport',
        BookType.modele => 'Modèle',
        BookType.autre => 'Autre',
      };

  /// Forme courte des badges.
  String get short => switch (this) {
        BookType.livre => 'Livre',
        BookType.dictionnaire => 'Dictionnaire',
        BookType.oeuvre => 'Œuvre',
        BookType.memoire => 'Mémoire',
        BookType.modele => 'Modèle',
        BookType.autre => 'Ouvrage',
      };

  String get description => switch (this) {
        BookType.livre => 'Manuels scolaires, livres de cours, ouvrages de référence',
        BookType.dictionnaire => 'Dictionnaires, lexiques, encyclopédies',
        BookType.oeuvre => 'Romans, œuvres au programme, poésie, théâtre',
        BookType.memoire => 'Mémoires, thèses, rapports de stage, exposés',
        BookType.modele => 'Lettres types, plans et structures exemplaires',
        BookType.autre => 'Tout autre document utile',
      };

  IconData get icon => switch (this) {
        BookType.livre => Icons.menu_book_rounded,
        BookType.dictionnaire => Icons.spellcheck_rounded,
        BookType.oeuvre => Icons.history_edu_rounded,
        BookType.memoire => Icons.article_outlined,
        BookType.modele => Icons.dashboard_customize_outlined,
        BookType.autre => Icons.inventory_2_outlined,
      };
}

extension BookInfoLabels on BookInfo {
  /// « Dictionnaire · Larousse · 2019 ».
  String label() => [
        type.short,
        if (publisher != null && publisher!.isNotEmpty) publisher!,
        if (year != null) '$year',
      ].join(' · ');
}

extension DocumentKindLabels on DocumentKind {
  String get label => switch (this) {
        DocumentKind.course => 'Cours',
        DocumentKind.exercise => 'Exercice',
        DocumentKind.exam => 'Sujet',
        DocumentKind.book => 'Ouvrage',
      };

  String get plural => switch (this) {
        DocumentKind.course => 'Cours',
        DocumentKind.exercise => 'Exercices',
        DocumentKind.exam => 'Sujets',
        DocumentKind.book => 'Ouvrages',
      };

  /// Pour les décomptes : `('sujet', 'sujets')`.
  (String, String) get noun => switch (this) {
        DocumentKind.course => ('cours', 'cours'),
        DocumentKind.exercise => ('exercice', 'exercices'),
        DocumentKind.exam => ('sujet', 'sujets'),
        DocumentKind.book => ('ouvrage', 'ouvrages'),
      };

  String get tagline => switch (this) {
        DocumentKind.course => 'Leçons, résumés et fiches de révision',
        DocumentKind.exercise => "Séries d'exercices, souvent corrigées",
        DocumentKind.exam => 'Devoirs, interrogations, examens, concours et bac',
        DocumentKind.book => 'Livres, dictionnaires, œuvres, mémoires et modèles',
      };

  IconData get icon => switch (this) {
        DocumentKind.course => Icons.auto_stories_outlined,
        DocumentKind.exercise => Icons.edit_note_rounded,
        DocumentKind.exam => Icons.assignment_outlined,
        DocumentKind.book => Icons.import_contacts_rounded,
      };

  /// Segment d'adresse : `/document/exam/…`.
  String get slug => name;

  static DocumentKind fromSlug(String? slug) =>
      DocumentKind.values.firstWhere((kind) => kind.name == slug, orElse: () => DocumentKind.course);
}

extension DocumentFormatLabels on DocumentFormat {
  String get label => switch (this) {
        DocumentFormat.pdf => 'PDF',
        DocumentFormat.document => 'Document',
        DocumentFormat.video => 'Vidéo',
        DocumentFormat.image => 'Image',
        DocumentFormat.audio => 'Audio',
        DocumentFormat.link => 'Lien',
      };

  IconData get icon => switch (this) {
        DocumentFormat.pdf => Icons.picture_as_pdf_outlined,
        DocumentFormat.document => Icons.description_outlined,
        DocumentFormat.video => Icons.play_circle_outline_rounded,
        DocumentFormat.image => Icons.image_outlined,
        DocumentFormat.audio => Icons.graphic_eq_rounded,
        DocumentFormat.link => Icons.link_rounded,
      };
}

extension ExamTypeLabels on ExamType {
  String get label => switch (this) {
        ExamType.bac => 'Baccalauréat',
        ExamType.brevet => 'Brevet · Concours de 9e',
        ExamType.concours => 'Concours',
        ExamType.examen => 'Examen',
        ExamType.devoir => 'Devoir',
        ExamType.interrogation => 'Interrogation',
      };

  /// Forme courte des badges : « Bac 2024 ».
  String get short => switch (this) {
        ExamType.bac => 'Bac',
        ExamType.brevet => 'Brevet',
        ExamType.concours => 'Concours',
        ExamType.examen => 'Examen',
        ExamType.devoir => 'Devoir',
        ExamType.interrogation => 'Interro',
      };
}

extension ExamInfoLabels on ExamInfo {
  /// « Bac 2024 », ou « Bac 2024 · Session de contrôle ».
  String label({bool withSession = false}) {
    final base = [type.short, if (year > 0) '$year'].join(' ');
    return withSession && session != null ? '$base · $session' : base;
  }
}

extension DocumentSortLabels on DocumentSort {
  String get label => switch (this) {
        DocumentSort.recent => 'Plus récents',
        DocumentSort.popular => 'Plus consultés',
        DocumentSort.downloaded => 'Plus téléchargés',
        DocumentSort.title => 'Titre (A → Z)',
      };
}

/// Années proposées : de l'année en cours à vingt-cinq ans en arrière.
List<int> examYears() {
  final now = DateTime.now().year;
  return List.generate(26, (index) => now - index);
}

extension DocumentVisibilityLabels on DocumentVisibility {
  String get label => switch (this) {
        DocumentVisibility.public => 'Public',
        DocumentVisibility.private => 'Privé',
        DocumentVisibility.personal => 'Personnel',
      };

  String get plural => switch (this) {
        DocumentVisibility.public => 'Publics',
        DocumentVisibility.private => 'Privés',
        DocumentVisibility.personal => 'Personnels',
      };

  String get description => switch (this) {
        DocumentVisibility.public => 'Dans la bibliothèque, pour tout le monde.',
        DocumentVisibility.private => 'Absent des listes : il s’ouvre avec un code d’accès que vous partagez.',
        DocumentVisibility.personal => 'Rangé dans votre bibliothèque personnelle : vous seul pouvez le voir.',
      };

  IconData get icon => switch (this) {
        DocumentVisibility.public => Icons.public_rounded,
        DocumentVisibility.private => Icons.key_rounded,
        DocumentVisibility.personal => Icons.lock_person_outlined,
      };
}

/// Motifs de signalement proposés au lecteur.
const reportReasons = [
  'Contenu inapproprié',
  'Violation de droits d’auteur',
  'Informations erronées',
  'Spam ou publicité',
  'Autre',
];
