import 'package:rabanet/features/library/domain/entities/library_document.dart';

/// Sources distantes de la bibliothèque.
///
/// Changer de base de données, c'est écrire une autre implémentation de ces
/// deux contrats et la déclarer dans `app/di.dart` : les dépôts, les cas
/// d'usage et les écrans restent inchangés.
abstract interface class DocumentRemoteDataSource {
  Future<List<LibraryDocument>> fetchLibrary();

  Future<LibraryDocument?> fetchDocument(DocumentKind kind, String id);

  Future<Correction?> fetchCorrection(String exerciseId);

  /// Tous les documents d'un auteur, privés compris.
  Future<List<LibraryDocument>> fetchByAuthor(String authorId);

  Future<void> createReport({
    required LibraryDocument document,
    required String reporterId,
    required String reporterName,
    required String reason,
  });
}

abstract interface class StatisticsRemoteDataSource {
  Future<Map<String, DocumentStats>> fetchStats(List<LibraryDocument> documents);

  Future<DocumentStats> fetchDocumentStats(LibraryDocument document);

  Future<void> increment(LibraryDocument document, StatCounter counter);

  Future<bool> toggleLike(LibraryDocument document, String userId);
}

enum StatCounter { views, downloads }
