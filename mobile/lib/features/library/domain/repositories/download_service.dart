import 'dart:typed_data';

/// Téléchargement et ouverture des fichiers sur l'appareil.
abstract interface class DownloadService {
  /// Contenu d'un fichier distant, pour l'afficher sans l'enregistrer (lecteur PDF).
  Future<Uint8List> fetchBytes(String url, {void Function(double fraction)? onProgress});

  /// Enregistre le fichier et renvoie son chemin local.
  /// [onProgress] reçoit une valeur entre 0 et 1, quand la taille est connue.
  Future<String> download({required String url, required String fileName, void Function(double fraction)? onProgress});

  /// Ouvre le fichier avec l'application adaptée de l'appareil.
  Future<void> open(String path);
}
