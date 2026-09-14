import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';
import 'package:synerzam/features/library/domain/usecases/library_usecases.dart';

class _CountingStatistics implements StatisticsRepository {
  int views = 0;

  @override
  Future<void> recordView(LibraryDocument document) async {
    views++;
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _MemoryLedger implements ViewLedger {
  final _counted = <String, DateTime>{};

  @override
  Future<bool> countedSince(String documentKey, DateTime since) async {
    final at = _counted[documentKey];
    return at != null && !at.isBefore(since);
  }

  @override
  Future<void> record(String documentKey, DateTime at) async {
    _counted[documentKey] = at;
  }
}

LibraryDocument _document({DocumentVisibility visibility = DocumentVisibility.public}) => LibraryDocument(
      id: 'd1',
      kind: DocumentKind.course,
      title: 'Les fonctions dérivées',
      description: '',
      discipline: Discipline.mathematique,
      format: DocumentFormat.pdf,
      visibility: visibility,
      media: const [],
      isDownloadable: true,
      author: DocumentAuthor(id: 'auteur', name: 'Awa Diallo'),
      publishedAt: DateTime(2026, 1, 1),
    );

void main() {
  late _CountingStatistics statistics;
  late DateTime now;
  late RecordView recordView;

  setUp(() {
    statistics = _CountingStatistics();
    now = DateTime(2026, 9, 14, 10);
    recordView = RecordView(statistics, _MemoryLedger(), clock: () => now);
  });

  test('ouvrir plusieurs fois une fiche ne compte qu’une vue par jour', () async {
    final document = _document();
    await recordView(document);
    await recordView(document);
    now = now.add(const Duration(hours: 3));
    await recordView(document);
    expect(statistics.views, 1);

    now = now.add(const Duration(hours: 22));
    await recordView(document);
    expect(statistics.views, 2);
  });

  test('l’auteur qui relit son document n’ajoute pas de vue', () async {
    await recordView(_document(), viewerId: 'auteur');
    expect(statistics.views, 0);
    await recordView(_document(), viewerId: 'lecteur');
    expect(statistics.views, 1);
  });

  test('un document personnel ne compte aucune vue', () async {
    await recordView(_document(visibility: DocumentVisibility.personal));
    expect(statistics.views, 0);
  });
}
