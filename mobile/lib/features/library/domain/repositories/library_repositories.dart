import 'package:rabanet/features/library/domain/entities/library_document.dart';

/// Lecture du fonds public.
///
/// Contrat du domaine : l'implémentation peut s'appuyer sur Firestore
/// aujourd'hui, sur une API demain, sans que rien ne change au-dessus.
abstract interface class DocumentRepository {
  /// Tous les documents publics et privés du fonds, cours, exercices et sujets.
  /// Les documents privés restent listés : on les ouvre avec un code d'accès.
  Future<List<LibraryDocument>> getLibrary({bool forceRefresh = false});

  Future<LibraryDocument> getDocument(DocumentKind kind, String id);

  /// Correction fournie à part, ou `null`.
  Future<Correction?> getCorrection(String exerciseId);

  /// Documents d'un auteur. Sans `includePrivate`, seulement les publics.
  Future<List<LibraryDocument>> getAuthorDocuments(String authorId, {bool includePrivate = false});

  Future<void> reportDocument({
    required LibraryDocument document,
    required String reporterId,
    required String reporterName,
    required String reason,
  });
}

/// Compteurs : consultations, téléchargements, mentions j'aime.
abstract interface class StatisticsRepository {
  /// Compteurs de plusieurs documents en une fois, par identifiant de document.
  Future<Map<String, DocumentStats>> getStats(List<LibraryDocument> documents);

  Future<DocumentStats> getDocumentStats(LibraryDocument document);

  Future<void> recordView(LibraryDocument document);

  Future<void> recordDownload(LibraryDocument document);

  /// Ajoute ou retire la mention ; renvoie `true` si le document est désormais aimé.
  Future<bool> toggleLike(LibraryDocument document, String userId);
}
