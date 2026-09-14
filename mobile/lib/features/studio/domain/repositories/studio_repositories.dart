import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';

/// Écriture des documents d'un auteur.
abstract interface class PublicationRepository {
  /// Tous les documents de l'auteur, privés compris.
  Future<List<LibraryDocument>> getMyDocuments(String authorId);

  /// Enregistre le document et renvoie son identifiant.
  Future<String> createDocument(NewDocument document);

  /// Rattache une correction fournie à part à un exercice ou un sujet.
  Future<void> attachCorrection(String exerciseId, NewCorrection correction);

  Future<void> updateDocument(LibraryDocument document, DocumentChanges changes);

  Future<void> deleteDocument(LibraryDocument document);
}

/// Stockage des fichiers. Appwrite aujourd'hui ; un autre service demain,
/// sans toucher au reste de l'application.
abstract interface class FileStorage {
  /// [onProgress] reçoit une valeur entre 0 et 1.
  Future<StoredFile> upload(LocalFile file, {void Function(double fraction)? onProgress});

  Future<void> delete(String fileId);
}

/// Rendu de la première page d'un PDF, qui sert de vignette.
abstract interface class ThumbnailGenerator {
  /// Image de la première page, ou `null` si le rendu est impossible.
  Future<LocalFile?> firstPage(LocalFile pdf);
}
