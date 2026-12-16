import 'dart:convert';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/data/mappers/document_mapper.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/offline_library.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Bibliothèque hors ligne : les fichiers dans le dossier privé de
/// l'application (aucune permission de stockage, invisibles des autres
/// applications), la fiche de chaque document dans les préférences.
class FileOfflineLibrary implements OfflineLibrary {
  FileOfflineLibrary(this._dio, this._storage, this._root);

  final Dio _dio;
  final SharedPreferences _storage;

  /// Dossier racine, fourni de l'extérieur (le dossier de l'application ;
  /// un dossier temporaire dans les tests).
  final Future<Directory> Function() _root;

  static const _key = 'synerzam.offlineLibrary';

  Map<String, dynamic> _index() {
    final raw = _storage.getString(_key);
    if (raw == null) return {};
    try {
      return jsonDecode(raw) as Map<String, dynamic>;
    } catch (_) {
      return {};
    }
  }

  Future<void> _write(Map<String, dynamic> index) => _storage.setString(_key, jsonEncode(index));

  SavedDocument? _decode(Map<String, dynamic> entry) {
    try {
      final collection = entry['collection'] as String;
      final document = DocumentMapper.fromFirestore(
        collection,
        entry['id'] as String,
        Map<String, dynamic>.from(entry['data'] as Map),
      );
      return SavedDocument(
        document: document,
        files: Map<String, String>.from(entry['files'] as Map),
        savedAt: DateTime.parse(entry['savedAt'] as String),
        bytes: (entry['bytes'] as num).toInt(),
      );
    } catch (_) {
      return null;
    }
  }

  @override
  List<SavedDocument> all() {
    final saved = [
      for (final entry in _index().values)
        if (entry is Map) _decode(Map<String, dynamic>.from(entry)),
    ].whereType<SavedDocument>().toList()
      ..sort((a, b) => b.savedAt.compareTo(a.savedAt));
    return saved;
  }

  @override
  SavedDocument? find(String key) {
    final entry = _index()[key];
    return entry is Map ? _decode(Map<String, dynamic>.from(entry)) : null;
  }

  Future<Directory> _folderFor(String key) async {
    final root = await _root();
    return Directory('${root.path}${Platform.pathSeparator}offline${Platform.pathSeparator}${key.replaceAll(':', '_')}');
  }

  @override
  Future<SavedDocument> save(LibraryDocument document, {void Function(double fraction)? onProgress}) async {
    final key = offlineKeyOf(document);
    final uploads = document.media.where((item) => item.source == MediaSource.upload).toList();
    final folder = await _folderFor(key);
    if (!folder.existsSync()) await folder.create(recursive: true);

    final files = <String, String>{};
    var bytes = 0;
    try {
      for (final (index, item) in uploads.indexed) {
        final path = '${folder.path}${Platform.pathSeparator}$index${_extensionOf(item)}';
        await _dio.download(
          item.url,
          path,
          onReceiveProgress: (received, total) {
            if (total > 0) onProgress?.call(((index + received / total) / uploads.length).clamp(0, 1).toDouble());
          },
        );
        files[item.id] = path;
        bytes += File(path).lengthSync();
      }
    } on DioException catch (error) {
      // Rien d'à moitié enregistré : on efface ce qui a été reçu.
      if (folder.existsSync()) await folder.delete(recursive: true);
      throw switch (error.type) {
        DioExceptionType.connectionError || DioExceptionType.connectionTimeout || DioExceptionType.receiveTimeout =>
          const NetworkFailure(),
        _ => StorageFailure(t('L’enregistrement a échoué. Réessayez.')),
      };
    } on FileSystemException {
      if (folder.existsSync()) await folder.delete(recursive: true);
      throw StorageFailure(t('Plus assez de place sur l’appareil.'));
    }

    final savedAt = DateTime.now();
    final index = _index()
      ..[key] = {
        'collection': DocumentMapper.collectionFor(document.kind),
        'id': document.id,
        'data': DocumentMapper.toStoredShape(document),
        'files': files,
        'savedAt': savedAt.toIso8601String(),
        'bytes': bytes,
      };
    await _write(index);
    onProgress?.call(1);
    return SavedDocument(document: document, files: files, savedAt: savedAt, bytes: bytes);
  }

  @override
  Future<void> remove(String key) async {
    final folder = await _folderFor(key);
    if (folder.existsSync()) await folder.delete(recursive: true);
    final index = _index()..remove(key);
    await _write(index);
  }

  /// Extension du fichier enregistré, pour que le lecteur et les autres
  /// applications le reconnaissent.
  static String _extensionOf(MediaItem item) {
    final match = RegExp(r'\.([A-Za-z0-9]{2,5})$').firstMatch(item.name.trim());
    if (match != null) return '.${match.group(1)!.toLowerCase()}';
    return switch (item.format) {
      DocumentFormat.pdf => '.pdf',
      DocumentFormat.image => '.jpg',
      DocumentFormat.video => '.mp4',
      DocumentFormat.audio => '.mp3',
      _ => item.isPdf ? '.pdf' : '',
    };
  }
}
