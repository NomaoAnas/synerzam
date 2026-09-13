import 'package:pdfx/pdfx.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';

/// Première page d'un PDF rendue en JPEG, comme le fait le site au dépôt.
class PdfxThumbnailGenerator implements ThumbnailGenerator {
  const PdfxThumbnailGenerator({this.width = 480, this.quality = 85});

  /// 480 px suffisent à une vignette nette sur un écran haute densité.
  final double width;
  final int quality;

  @override
  Future<LocalFile?> firstPage(LocalFile pdf) async {
    PdfDocument? document;
    try {
      if (pdf.path != null) {
        document = await PdfDocument.openFile(pdf.path!);
      } else if (pdf.bytes != null) {
        document = await PdfDocument.openData(pdf.bytes!);
      } else {
        return null;
      }

      final page = await document.getPage(1);
      try {
        final image = await page.render(
          width: width,
          height: width * page.height / page.width,
          format: PdfPageImageFormat.jpeg,
          backgroundColor: '#FFFFFF',
          quality: quality,
        );
        if (image == null) return null;
        return LocalFile(
          name: '${_baseName(pdf.name)}-apercu.jpg',
          size: image.bytes.length,
          bytes: image.bytes,
          mimeType: 'image/jpeg',
        );
      } finally {
        await page.close();
      }
    } catch (_) {
      return null;
    } finally {
      await document?.close();
    }
  }

  static String _baseName(String name) {
    final base = name.replaceAll(RegExp(r'\.pdf$', caseSensitive: false), '');
    final safe = base.replaceAll(RegExp(r'[^A-Za-z0-9_-]+'), '-').replaceAll(RegExp(r'-+'), '-');
    return safe.isEmpty ? 'document' : safe;
  }
}
