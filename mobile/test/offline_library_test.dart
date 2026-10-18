import 'dart:io';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/data/mappers/document_mapper.dart';
import 'package:synerzam/features/library/data/services/file_offline_library.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';
import 'package:synerzam/features/library/domain/usecases/save_for_offline.dart';

import 'support/fixtures.dart';

/// Serveur de fichiers simulé : chaque adresse renvoie quelques octets, ou
/// une panne réseau si elle est marquée comme telle.
class _FakeFiles implements HttpClientAdapter {
  final failing = <String>{};
  int requests = 0;

  @override
  Future<ResponseBody> fetch(RequestOptions options, Stream<Uint8List>? requestStream, Future<void>? cancelFuture) async {
    requests++;
    if (failing.contains(options.uri.toString())) {
      throw DioException.connectionError(requestOptions: options, reason: 'hors ligne');
    }
    final bytes = Uint8List.fromList(List.filled(1024, 7));
    return ResponseBody.fromBytes(bytes, 200, headers: {
      Headers.contentLengthHeader: ['${bytes.length}'],
    });
  }

  @override
  void close({bool force = false}) {}
}

class _CountingStatistics implements StatisticsRepository {
  int downloads = 0;

  @override
  Future<void> recordDownload(LibraryDocument document) async => downloads++;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  late Directory root;
  late _FakeFiles files;
  late FileOfflineLibrary library;

  const second = MediaItem(id: 'm2', source: MediaSource.upload, url: 'https://f/annexe', name: 'Fichier 2', format: DocumentFormat.image);
  const youtube = MediaItem(id: 'y1', source: MediaSource.youtube, url: 'https://youtu.be/x', name: 'Vidéo');

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    root = await Directory.systemTemp.createTemp('synerzam_offline_');
    files = _FakeFiles();
    library = FileOfflineLibrary(Dio()..httpClientAdapter = files, await SharedPreferences.getInstance(), () async => root);
  });

  tearDown(() async {
    if (root.existsSync()) await root.delete(recursive: true);
  });

  test('enregistre les fichiers (pas les liens) et les retrouve après relance', () async {
    final document = doc('c1', media: const [pdf, second, youtube], description: 'Un cours');
    final progress = <double>[];
    final saved = await library.save(document, onProgress: progress.add);

    expect(saved.files.keys, ['m1', 'm2'], reason: 'le lien YouTube se consulte en ligne');
    expect(File(saved.files['m1']!).existsSync(), isTrue);
    expect(saved.files['m1'], endsWith('.pdf'));
    expect(saved.files['m2'], endsWith('.jpg'));
    expect(saved.bytes, 2048);
    expect(progress.last, 1);

    // Une autre instance, comme après un redémarrage, retrouve le document.
    final reopened = FileOfflineLibrary(Dio(), await SharedPreferences.getInstance(), () async => root);
    final found = reopened.find('course:c1');
    expect(found?.document.title, 'Document c1');
    expect(found?.document.description, 'Un cours');
    expect(found?.document.media, hasLength(3));
    expect(reopened.all().map((entry) => entry.key), ['course:c1']);
  });

  test('une panne en cours de route n’enregistre rien à moitié', () async {
    files.failing.add('https://f/annexe');
    final document = doc('c2', media: const [pdf, second]);
    await expectLater(library.save(document), throwsA(isA<NetworkFailure>()));
    expect(library.find('course:c2'), isNull);
    expect(Directory('${root.path}/offline/course_c2').existsSync(), isFalse);
  });

  test('retirer un document efface ses fichiers', () async {
    final saved = await library.save(doc('c3', media: const [pdf]));
    final path = saved.files['m1']!;
    await library.remove('course:c3');
    expect(File(path).existsSync(), isFalse);
    expect(library.all(), isEmpty);
  });

  test('un sujet garde son épreuve et sa famille une fois relu', () {
    final exam = doc('x1', kind: DocumentKind.exam, media: const [pdf], hasCorrection: true);
    final restored = DocumentMapper.fromFirestore('exercises', 'x1', DocumentMapper.toStoredShape(exam));
    expect(restored.kind, DocumentKind.exam);
    expect(restored.exam?.type, ExamType.bac);
    expect(restored.exam?.year, 2025);
    expect(restored.hasCorrection, isTrue);
    expect(restored.publishedAt.isAtSameMomentAs(exam.publishedAt), isTrue);
  });

  group('règles d’enregistrement', () {
    test('refusé si l’auteur interdit le téléchargement', () async {
      final locked = LibraryDocument(
        id: 'p1',
        kind: DocumentKind.course,
        title: 'Protégé',
        description: '',
        discipline: Discipline.autre,
        format: DocumentFormat.pdf,
        visibility: DocumentVisibility.public,
        media: const [pdf],
        isDownloadable: false,
        author: const DocumentAuthor(id: 'a', name: 'A'),
        publishedAt: DateTime(2026),
      );
      expect(canSaveOffline(locked), isFalse);
      await expectLater(SaveForOffline(library, _CountingStatistics()).call(locked), throwsA(isA<PermissionFailure>()));
      expect(files.requests, 0);
    });

    test('un document fait seulement de liens ne s’enregistre pas', () {
      expect(canSaveOffline(doc('l1', media: const [youtube])), isFalse);
    });

    test('l’enregistrement compte comme un téléchargement', () async {
      final statistics = _CountingStatistics();
      await SaveForOffline(library, statistics).call(doc('c4', media: const [pdf]));
      expect(statistics.downloads, 1);
    });
  });
}
