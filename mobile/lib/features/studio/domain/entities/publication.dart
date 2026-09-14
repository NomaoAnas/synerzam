import 'dart:typed_data';

import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Fichier choisi sur l'appareil, avant envoi.
class LocalFile {
  const LocalFile({required this.name, required this.size, this.path, this.bytes, this.mimeType});

  final String name;
  final int size;

  /// Chemin sur l'appareil, quand il existe.
  final String? path;

  /// Contenu en mémoire, quand le fichier n'a pas de chemin (vignette générée…).
  final Uint8List? bytes;
  final String? mimeType;

  String get extension => name.contains('.') ? name.split('.').last.toLowerCase() : '';
  bool get isPdf => extension == 'pdf' || mimeType == 'application/pdf';
}

/// Fichier enregistré dans le stockage distant.
class StoredFile {
  const StoredFile({required this.id, required this.url, required this.name});

  final String id;
  final String url;
  final String name;
}

/// Corrigé saisi au dépôt d'un exercice ou d'un sujet.
class CorrectionDraft {
  const CorrectionDraft({this.includedInDocument = false, this.files = const [], this.links = const []});

  /// La correction figure dans le fichier de l'énoncé.
  final bool includedInDocument;
  final List<LocalFile> files;
  final List<String> links;

  bool get isEmpty => !includedInDocument && files.isEmpty && links.isEmpty;
}

/// Tout ce que l'auteur a saisi pour publier un document.
class PublicationDraft {
  const PublicationDraft({
    required this.kind,
    required this.title,
    required this.discipline,
    required this.format,
    this.description = '',
    this.files = const [],
    this.links = const [],
    this.visibility = DocumentVisibility.public,
    this.invitationCode,
    this.isDownloadable = true,
    this.exam,
    this.book,
    this.rightsConfirmed = false,
    this.correction,
  });

  final DocumentKind kind;
  final String title;
  final String description;
  final Discipline discipline;
  final DocumentFormat format;
  final List<LocalFile> files;

  /// Liens externes ou YouTube.
  final List<String> links;
  final DocumentVisibility visibility;
  final String? invitationCode;
  final bool isDownloadable;
  final ExamInfo? exam;

  /// Ouvrages : type, auteur, éditeur, année.
  final BookInfo? book;

  /// Ouvrages : « J'ai le droit de le partager », exigé pour le diffuser.
  final bool rightsConfirmed;
  final CorrectionDraft? correction;
}

/// Document prêt à enregistrer : fichiers déjà envoyés, vignette comprise.
class NewDocument {
  const NewDocument({
    required this.kind,
    required this.title,
    required this.description,
    required this.discipline,
    required this.format,
    required this.media,
    required this.visibility,
    required this.isDownloadable,
    required this.author,
    this.invitationCode,
    this.thumbnailUrl,
    this.exam,
    this.book,
    this.rightsConfirmed = false,
    this.hasCorrection = false,
    this.correctionIncluded = false,
  });

  final DocumentKind kind;
  final String title;
  final String description;
  final Discipline discipline;
  final DocumentFormat format;
  final List<MediaItem> media;
  final DocumentVisibility visibility;
  final String? invitationCode;
  final bool isDownloadable;
  final DocumentAuthor author;
  final String? thumbnailUrl;
  final ExamInfo? exam;
  final BookInfo? book;
  final bool rightsConfirmed;
  final bool hasCorrection;
  final bool correctionIncluded;
}

class NewCorrection {
  const NewCorrection({
    required this.title,
    required this.description,
    required this.discipline,
    required this.format,
    required this.media,
    required this.authorId,
    this.visibility = DocumentVisibility.public,
  });

  final String title;
  final String description;
  final Discipline discipline;
  final DocumentFormat format;
  final List<MediaItem> media;
  final String authorId;

  /// Personnelle quand l'exercice l'est ; partagée sinon.
  final DocumentVisibility visibility;
}

/// Modifications apportées à un document déjà publié.
class DocumentChanges {
  const DocumentChanges({
    required this.title,
    required this.description,
    required this.visibility,
    required this.isDownloadable,
    this.invitationCode,
    this.exam,
    this.book,
    this.rightsConfirmed = false,
  });

  final String title;
  final String description;
  final DocumentVisibility visibility;
  final String? invitationCode;
  final bool isDownloadable;
  final ExamInfo? exam;
  final BookInfo? book;
  final bool rightsConfirmed;
}

/// Avancement d'une publication, pour la barre de progression.
class PublishProgress {
  const PublishProgress(this.label, this.fraction);

  final String label;

  /// Entre 0 et 1.
  final double fraction;
}
