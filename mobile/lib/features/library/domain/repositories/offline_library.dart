import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Un document enregistré sur l'appareil pour être lu sans connexion.
class SavedDocument {
  const SavedDocument({required this.document, required this.files, required this.savedAt, required this.bytes});

  final LibraryDocument document;

  /// Fichier local de chaque contenu enregistré, par identifiant de contenu.
  final Map<String, String> files;
  final DateTime savedAt;

  /// Place occupée sur l'appareil.
  final int bytes;

  String get key => offlineKeyOf(document);

  String? pathOf(MediaItem item) => files[item.id];
}

String offlineKeyOf(LibraryDocument document) => '${document.kind.name}:${document.id}';

/// Bibliothèque hors ligne : les documents gardés sur l'appareil.
///
/// Contrat du domaine : aujourd'hui des fichiers dans le dossier privé de
/// l'application, demain autre chose, sans que les écrans changent.
abstract interface class OfflineLibrary {
  /// Du plus récemment enregistré au plus ancien.
  List<SavedDocument> all();

  SavedDocument? find(String key);

  /// Enregistre les fichiers téléversés de [document] (pas les liens, qui se
  /// consultent en ligne). [onProgress] va de 0 à 1 sur l'ensemble.
  Future<SavedDocument> save(LibraryDocument document, {void Function(double fraction)? onProgress});

  Future<void> remove(String key);
}
