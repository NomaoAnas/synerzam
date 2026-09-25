import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Sources distantes de la bibliothèque.
///
/// Changer de base de données, c'est écrire une autre implémentation de ces
/// deux contrats et la déclarer dans `app/di.dart` : les dépôts, les cas
/// d'usage et les écrans restent inchangés.
abstract interface class DocumentRemoteDataSource {
  /// Documents publics, les plus récents d'abord. Avec [fromCache], la copie
  /// gardée sur l'appareil lors de la dernière lecture, sans appel réseau.
  Future<List<LibraryDocument>> fetchLibrary({bool fromCache = false});

  Future<LibraryDocument?> fetchDocument(DocumentKind kind, String id);

  /// Correction fournie à part pour [exercise], ou `null`.
  Future<Correction?> fetchCorrection(LibraryDocument exercise);

  /// Documents d'un auteur : les publics seulement avec [publicOnly], sinon
  /// tous (privés et personnels compris), ce que seul l'auteur peut lire.
  Future<List<LibraryDocument>> fetchByAuthor(String authorId, {required bool publicOnly});

  Future<void> createReport({
    required LibraryDocument document,
    required String reporterId,
    required String reporterName,
    required String reason,
  });
}

abstract interface class StatisticsRemoteDataSource {
  /// Avec [fromCache], les compteurs gardés sur l'appareil, sans appel réseau.
  Future<Map<String, DocumentStats>> fetchStats(List<LibraryDocument> documents, {bool fromCache = false});

  Future<DocumentStats> fetchDocumentStats(LibraryDocument document);

  Future<void> increment(LibraryDocument document, StatCounter counter);

  Future<bool> toggleLike(LibraryDocument document, String userId);
}

enum StatCounter { views, downloads }
