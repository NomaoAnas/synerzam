import 'dart:typed_data';

import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';
import 'package:synerzam/features/studio/domain/usecases/publish_document.dart';

/// Doublures : le cas d'usage se teste sans Firebase ni Appwrite, uniquement
/// à travers les contrats du domaine.
class _FakePublications implements PublicationRepository {
  final created = <NewDocument>[];
  final corrections = <(String, NewCorrection)>[];

  @override
  Future<String> createDocument(NewDocument document) async {
    created.add(document);
    return 'doc-${created.length}';
  }

  @override
  Future<void> attachCorrection(String exerciseId, NewCorrection correction) async =>
      corrections.add((exerciseId, correction));

  @override
  Future<List<LibraryDocument>> getMyDocuments(String authorId) async => const [];

  @override
  Future<void> updateDocument(LibraryDocument document, DocumentChanges changes) async {}

  @override
  Future<void> deleteDocument(LibraryDocument document) async {}
}

class _FakeStorage implements FileStorage {
  final uploaded = <String>[];

  @override
  Future<StoredFile> upload(LocalFile file, {void Function(double fraction)? onProgress}) async {
    onProgress?.call(1);
    uploaded.add(file.name);
    return StoredFile(id: 'f${uploaded.length}', url: 'https://stockage/${file.name}', name: file.name);
  }

  @override
  Future<void> delete(String fileId) async {}
}

class _FakeThumbnails implements ThumbnailGenerator {
  _FakeThumbnails({this.fails = false});

  final bool fails;

  @override
  Future<LocalFile?> firstPage(LocalFile pdf) async {
    if (fails) throw StateError('rendu impossible');
    return LocalFile(name: 'apercu.jpg', size: 3, bytes: Uint8List(3), mimeType: 'image/jpeg');
  }
}

const _author = DocumentAuthor(id: 't1', name: 'Awa Diallo');
const _pdf = LocalFile(name: 'enonce.pdf', size: 1200, path: '/tmp/enonce.pdf');

PublicationDraft _draft({
  DocumentKind kind = DocumentKind.exercise,
  List<LocalFile> files = const [_pdf],
  List<String> links = const [],
  DocumentVisibility visibility = DocumentVisibility.public,
  ExamInfo? exam,
  CorrectionDraft? correction,
  String title = 'Suites numériques',
}) =>
    PublicationDraft(
      kind: kind,
      title: title,
      discipline: Discipline.mathematique,
      format: DocumentFormat.pdf,
      files: files,
      links: links,
      visibility: visibility,
      exam: exam,
      correction: correction,
    );

void main() {
  late _FakePublications publications;
  late _FakeStorage storage;

  setUp(() {
    publications = _FakePublications();
    storage = _FakeStorage();
  });

  test('envoie les fichiers, tire la vignette et enregistre le document', () async {
    final progress = <double>[];
    final id = await PublishDocument(publications, storage, _FakeThumbnails())(
      _draft(links: const ['https://youtu.be/dQw4w9WgXcQ']),
      _author,
      onProgress: (step) => progress.add(step.fraction),
    );

    expect(id, 'doc-1');
    expect(storage.uploaded, ['enonce.pdf', 'apercu.jpg']);
    final document = publications.created.single;
    expect(document.thumbnailUrl, 'https://stockage/apercu.jpg');
    expect(document.media.map((item) => item.source), [MediaSource.upload, MediaSource.youtube]);
    expect(document.invitationCode, isNull);
    expect(progress.last, 1);
  });

  test('un document privé reçoit un code d’accès', () async {
    await PublishDocument(publications, storage, _FakeThumbnails())(
      _draft(visibility: DocumentVisibility.private),
      _author,
    );
    expect(publications.created.single.invitationCode, hasLength(8));
  });

  test('une vignette impossible n’empêche pas la publication', () async {
    await PublishDocument(publications, storage, _FakeThumbnails(fails: true))(_draft(), _author);
    expect(publications.created.single.thumbnailUrl, isNull);
  });

  test('le corrigé d’un sujet est rattaché à part', () async {
    await PublishDocument(publications, storage, _FakeThumbnails())(
      _draft(
        kind: DocumentKind.exam,
        exam: const ExamInfo(type: ExamType.bac, year: 2024),
        correction: const CorrectionDraft(files: [LocalFile(name: 'corrige.pdf', size: 10, path: '/tmp/c.pdf')]),
      ),
      _author,
    );

    final document = publications.created.single;
    expect(document.hasCorrection, isTrue);
    expect(document.correctionIncluded, isFalse);
    expect(document.exam?.type, ExamType.bac);
    final (exerciseId, correction) = publications.corrections.single;
    expect(exerciseId, 'doc-1');
    expect(correction.title, 'Corrigé - Suites numériques');
    expect(correction.media.single.name, 'corrige.pdf');
  });

  test('une correction incluse ne crée pas de document à part', () async {
    await PublishDocument(publications, storage, _FakeThumbnails())(
      _draft(correction: const CorrectionDraft(includedInDocument: true)),
      _author,
    );
    expect(publications.created.single.correctionIncluded, isTrue);
    expect(publications.corrections, isEmpty);
  });

  test('refuse un brouillon incomplet', () async {
    final publish = PublishDocument(publications, storage, _FakeThumbnails());
    await expectLater(publish(_draft(title: 'ab'), _author), throwsA(isA<ValidationFailure>()));
    await expectLater(publish(_draft(files: const []), _author), throwsA(isA<ValidationFailure>()));
    await expectLater(publish(_draft(kind: DocumentKind.exam), _author), throwsA(isA<ValidationFailure>()));
    expect(publications.created, isEmpty);
    expect(storage.uploaded, isEmpty);
  });
}
