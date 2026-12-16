import 'dart:io';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/domain/repositories/download_service.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Fichiers enregistrés dans le dossier de l'application : aucune permission
/// de stockage n'est nécessaire, et ils restent consultables hors ligne.
class DioDownloadService implements DownloadService {
  DioDownloadService(this._dio);

  final Dio _dio;

  @override
  Future<Uint8List> fetchBytes(String url, {void Function(double fraction)? onProgress}) async {
    try {
      final response = await _dio.get<List<int>>(
        url,
        options: Options(responseType: ResponseType.bytes),
        onReceiveProgress: (received, total) {
          if (total > 0) onProgress?.call((received / total).clamp(0, 1).toDouble());
        },
      );
      return Uint8List.fromList(response.data ?? const []);
    } on DioException catch (error) {
      throw _failure(error, t('Le fichier n’a pas pu être chargé.'));
    }
  }

  @override
  Future<String> download({required String url, required String fileName, void Function(double fraction)? onProgress}) async {
    final root = await getApplicationDocumentsDirectory();
    final folder = Directory('${root.path}${Platform.pathSeparator}SynerZam');
    if (!folder.existsSync()) await folder.create(recursive: true);
    final path = '${folder.path}${Platform.pathSeparator}$fileName';

    try {
      await _dio.download(
        url,
        path,
        onReceiveProgress: (received, total) {
          if (total > 0) onProgress?.call((received / total).clamp(0, 1).toDouble());
        },
      );
      return path;
    } on DioException catch (error) {
      final file = File(path);
      if (file.existsSync()) await file.delete();
      throw _failure(error, t('Le téléchargement a échoué. Réessayez.'));
    }
  }

  static Failure _failure(DioException error, String message) => switch (error.type) {
        DioExceptionType.connectionError ||
        DioExceptionType.connectionTimeout ||
        DioExceptionType.receiveTimeout =>
          const NetworkFailure(),
        _ => StorageFailure(message),
      };

  @override
  Future<void> open(String path) async {
    final result = await OpenFilex.open(path);
    if (result.type == ResultType.done) return;
    throw ValidationFailure(switch (result.type) {
      ResultType.noAppToOpen => t('Aucune application de cet appareil ne sait ouvrir ce fichier.'),
      ResultType.fileNotFound => t('Le fichier téléchargé est introuvable.'),
      _ => t("Impossible d'ouvrir le fichier."),
    });
  }
}
