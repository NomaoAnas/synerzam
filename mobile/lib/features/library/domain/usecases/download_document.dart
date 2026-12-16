import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/download_service.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Télécharge un fichier d'un document, si l'auteur l'autorise, et le compte.
class DownloadDocument {
  const DownloadDocument(this._downloads, this._statistics);

  final DownloadService _downloads;
  final StatisticsRepository _statistics;

  Future<String> call(LibraryDocument document, MediaItem file, {void Function(double fraction)? onProgress}) async {
    if (!document.isDownloadable) {
      throw PermissionFailure(t("L'auteur n'autorise pas le téléchargement de ce document."));
    }
    if (file.source != MediaSource.upload) {
      throw ValidationFailure(t('Ce contenu est un lien : il se consulte en ligne.'));
    }
    final path = await _downloads.download(url: file.url, fileName: fileNameFor(document, file), onProgress: onProgress);
    await _statistics.recordDownload(document);
    return path;
  }

  Future<void> open(String path) => _downloads.open(path);

  /// Nom du fichier enregistré : celui d'origine, sinon le titre du document.
  /// Les anciens documents n'ont pas gardé le nom, d'où l'extension déduite.
  static String fileNameFor(LibraryDocument document, MediaItem file) {
    final original = file.name.trim();
    final hasExtension = RegExp(r'\.[A-Za-z0-9]{2,5}$').hasMatch(original);
    final base = hasExtension ? original : ((original.startsWith('Fichier') || original.startsWith(t('Fichier'))) ? document.title : original);
    final safe = base.replaceAll(RegExp(r'[\\/:*?"<>|]+'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
    if (hasExtension) return safe;
    final extension = switch (file.format ?? document.format) {
      DocumentFormat.pdf => '.pdf',
      DocumentFormat.image => '.jpg',
      DocumentFormat.video => '.mp4',
      DocumentFormat.audio => '.mp3',
      _ => file.isPdf ? '.pdf' : '',
    };
    return '${safe.isEmpty ? 'document' : safe}$extension';
  }
}
