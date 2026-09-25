import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Lecture du fonds.
///
/// Contrat du domaine : l'implémentation peut s'appuyer sur Firestore
/// aujourd'hui, sur une API demain, sans que rien ne change au-dessus.
abstract interface class DocumentRepository {
  /// Les documents publics du fonds : cours, exercices, sujets et ouvrages.
  /// Les documents privés n'en font pas partie : ils s'ouvrent avec leur code.
  Future<List<LibraryDocument>> getLibrary({bool forceRefresh = false});

  Future<LibraryDocument> getDocument(DocumentKind kind, String id);

  /// Correction fournie à part pour [exercise], ou `null`.
  Future<Correction?> getCorrection(LibraryDocument exercise);

  /// Documents d'un auteur : les publics, ou tous avec [asAuthor] — ce que
  /// seul l'auteur lui-même peut demander.
  Future<List<LibraryDocument>> getAuthorDocuments(String authorId, {bool asAuthor = false});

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
  /// [forceRefresh] ignore toute copie récente et relit le serveur.
  Future<Map<String, DocumentStats>> getStats(List<LibraryDocument> documents, {bool forceRefresh = false});

  Future<DocumentStats> getDocumentStats(LibraryDocument document);

  Future<void> recordView(LibraryDocument document);

  Future<void> recordDownload(LibraryDocument document);

  /// Ajoute ou retire la mention ; renvoie `true` si le document est désormais aimé.
  Future<bool> toggleLike(LibraryDocument document, String userId);
}

/// Consultations déjà comptées depuis cet appareil. Sans lui, ouvrir, fermer
/// et rouvrir une fiche ajouterait une vue à chaque fois.
abstract interface class ViewLedger {
  /// `true` si ce document a déjà été compté depuis [since].
  Future<bool> countedSince(String documentKey, DateTime since);

  Future<void> record(String documentKey, DateTime at);
}
