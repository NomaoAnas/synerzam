import 'dart:io';

import 'package:appwrite/appwrite.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Fichiers rangés dans le compartiment Appwrite du site.
///
/// Pour changer de stockage (Firebase Storage, S3…), il suffit d'écrire une
/// autre implémentation de [FileStorage] et de la déclarer dans `app/di.dart`.
class AppwriteFileStorage implements FileStorage {
  AppwriteFileStorage({required Client client, required this.endpoint, required this.projectId, required this.bucketId})
      : _storage = Storage(client);

  final Storage _storage;
  final String endpoint;
  final String projectId;
  final String bucketId;

  /// Adresse publique d'un fichier, sous la même forme que sur le site.
  String viewUrl(String fileId) => '$endpoint/storage/buckets/$bucketId/files/$fileId/view?project=$projectId';

  @override
  Future<StoredFile> upload(LocalFile file, {void Function(double fraction)? onProgress}) async {
    final InputFile input;
    if (file.path != null) {
      input = InputFile.fromPath(path: file.path!, filename: file.name, contentType: file.mimeType);
    } else if (file.bytes != null) {
      input = InputFile.fromBytes(bytes: file.bytes!, filename: file.name, contentType: file.mimeType);
    } else {
      throw StorageFailure(t('Fichier illisible sur cet appareil.'));
    }

    try {
      final created = await _storage.createFile(
        bucketId: bucketId,
        fileId: ID.unique(),
        file: input,
        onProgress: (progress) => onProgress?.call((progress.progress / 100).clamp(0, 1).toDouble()),
      );
      return StoredFile(id: created.$id, url: viewUrl(created.$id), name: file.name);
    } on SocketException {
      throw const NetworkFailure();
    } on AppwriteException catch (error) {
      throw StorageFailure(_message(error));
    }
  }

  @override
  Future<void> delete(String fileId) async {
    try {
      await _storage.deleteFile(bucketId: bucketId, fileId: fileId);
    } on SocketException {
      throw const NetworkFailure();
    } on AppwriteException catch (error) {
      throw StorageFailure(_message(error));
    }
  }

  static String _message(AppwriteException error) => switch (error.type) {
        'storage_file_size_exceeded' || 'storage_invalid_file_size' => t('Ce fichier dépasse la taille autorisée.'),
        'storage_file_type_unsupported' => t("Ce type de fichier n'est pas accepté."),
        _ => const StorageFailure().message,
      };
}
