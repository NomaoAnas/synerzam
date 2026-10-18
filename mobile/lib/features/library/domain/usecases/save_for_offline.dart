import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';
import 'package:synerzam/features/library/domain/repositories/offline_library.dart';

/// Peut-on garder [document] pour le lire hors ligne ? Il faut que l'auteur
/// autorise le téléchargement et qu'il contienne au moins un fichier (un lien
/// YouTube ou externe ne se garde pas).
bool canSaveOffline(LibraryDocument document) =>
    document.isDownloadable && document.media.any((item) => item.source == MediaSource.upload);

/// Enregistre un document sur l'appareil ; l'enregistrement compte comme un
/// téléchargement, comme sur le site.
class SaveForOffline {
  const SaveForOffline(this._offline, this._statistics);

  final OfflineLibrary _offline;
  final StatisticsRepository _statistics;

  Future<SavedDocument> call(LibraryDocument document, {void Function(double fraction)? onProgress}) async {
    if (!document.isDownloadable) {
      throw const PermissionFailure("L'auteur n'autorise pas le téléchargement de ce document.");
    }
    if (!canSaveOffline(document)) {
      throw const ValidationFailure('Ce document ne contient que des liens : il se consulte en ligne.');
    }
    final saved = await _offline.save(document, onProgress: onProgress);
    await _statistics.recordDownload(document);
    return saved;
  }
}
