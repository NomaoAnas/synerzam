import 'package:file_picker/file_picker.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/document_picker.dart';

class DeviceDocumentPicker implements DocumentPicker {
  const DeviceDocumentPicker();

  static const _mimeTypes = {
    'pdf': 'application/pdf',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'png': 'image/png',
    'webp': 'image/webp',
    'gif': 'image/gif',
    'mp4': 'video/mp4',
    'mov': 'video/quicktime',
    'webm': 'video/webm',
    'mp3': 'audio/mpeg',
    'm4a': 'audio/mp4',
    'wav': 'audio/wav',
    'doc': 'application/msword',
    'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'ppt': 'application/vnd.ms-powerpoint',
    'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'xls': 'application/vnd.ms-excel',
    'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'txt': 'text/plain',
  };

  @override
  Future<List<LocalFile>> pick({bool multiple = true, List<String>? extensions}) async {
    final picked = await FilePicker.pickFiles(
      type: extensions == null ? FileType.any : FileType.custom,
      allowedExtensions: extensions,
    );
    final files = multiple ? picked : picked.take(1);

    return [
      for (final file in files)
        LocalFile(
          name: file.name,
          size: await file.length(),
          path: file.path,
          // Sans chemin (fichier distant, fournisseur de contenu), on lit le contenu.
          bytes: file.path == null ? await file.readAsBytes() : null,
          mimeType: _mimeTypes[file.name.split('.').last.toLowerCase()],
        ),
    ];
  }
}
