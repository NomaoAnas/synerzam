import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/core/data/sync_stamps.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/data/repositories/library_repositories_impl.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/usecases/library_usecases.dart';

import 'support/fixtures.dart';

/// Source simulée : compte les lectures serveur et les lectures de la copie locale.
class _FakeDocuments implements DocumentRemoteDataSource {
  List<LibraryDocument> server = [doc('a'), doc('b')];
  List<LibraryDocument> cache = [];
  int serverReads = 0;
  int cacheReads = 0;
  int authorReads = 0;
  Completer<void>? gate;
  Object? failure;

  @override
  Future<List<LibraryDocument>> fetchLibrary({bool fromCache = false}) async {
    if (fromCache) {
      cacheReads++;
      return cache;
    }
    serverReads++;
    await gate?.future;
    if (failure != null) throw failure!;
    cache = List.of(server);
    return server;
  }

  @override
  Future<List<LibraryDocument>> fetchByAuthor(String authorId, {required bool publicOnly}) async {
    authorReads++;
    return server.where((document) => document.author.id == authorId).toList();
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

class _FakeStats implements StatisticsRemoteDataSource {
  int serverReads = 0;
  int cacheReads = 0;
  bool fail = false;

  @override
  Future<Map<String, DocumentStats>> fetchStats(List<LibraryDocument> documents, {bool fromCache = false}) async {
    fromCache ? cacheReads++ : serverReads++;
    if (fail && !fromCache) throw StateError('hors ligne');
    return {for (final document in documents) document.id: const DocumentStats(views: 3)};
  }

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

void main() {
  late _FakeDocuments remote;
  late MemorySyncStamps stamps;
  late DateTime now;

  DocumentRepositoryImpl repository() => DocumentRepositoryImpl(remote, stamps: stamps, clock: () => now);

  setUp(() {
    remote = _FakeDocuments();
    stamps = MemorySyncStamps();
    now = DateTime(2026, 9, 25, 10);
  });

  group('fonds', () {
    test('plusieurs écrans qui le demandent en même temps partagent une seule lecture', () async {
      final repo = repository();
      remote.gate = Completer();
      final first = repo.getLibrary();
      final second = repo.getLibrary();
      remote.gate!.complete();
      expect(await first, hasLength(2));
      expect(await second, hasLength(2));
      expect(remote.serverReads, 1);
    });

    test('gardé en mémoire quelques minutes, sans rien relire', () async {
      final repo = repository();
      await repo.getLibrary();
      now = now.add(const Duration(minutes: 4));
      await repo.getLibrary();
      expect(remote.serverReads, 1);
      expect(remote.cacheReads, 0);
    });

    test('au-delà, la copie locale sert tant que la lecture serveur est récente', () async {
      final repo = repository();
      await repo.getLibrary();
      now = now.add(const Duration(minutes: 6));
      await repo.getLibrary();
      expect(remote.serverReads, 1);
      expect(remote.cacheReads, 1);

      now = now.add(const Duration(minutes: 10));
      await repo.getLibrary();
      expect(remote.serverReads, 2, reason: 'plus de 15 minutes après la dernière lecture serveur');
    });

    test('relancer l’application ne relit pas le serveur', () async {
      await repository().getLibrary();
      now = now.add(const Duration(minutes: 2));
      final documents = await repository().getLibrary();
      expect(documents, hasLength(2));
      expect(remote.serverReads, 1);
      expect(remote.cacheReads, 1);
    });

    test('une copie locale vide renvoie au serveur', () async {
      await repository().getLibrary();
      remote.cache = [];
      await repository().getLibrary();
      expect(remote.serverReads, 2);
    });

    test('tirer pour actualiser relit toujours le serveur', () async {
      final repo = repository();
      await repo.getLibrary();
      remote.server = [doc('a'), doc('b'), doc('c')];
      final documents = await repo.getLibrary(forceRefresh: true);
      expect(documents, hasLength(3));
      expect(remote.serverReads, 2);
    });

    test('après une publication, le cache est vidé', () async {
      final repo = repository();
      await repo.getLibrary();
      repo.invalidate();
      await repository().getLibrary();
      expect(remote.serverReads, 2);
    });

    test('une erreur Firebase devient une erreur métier, et rien n’est gardé', () async {
      final repo = repository();
      remote.failure = FirebaseException(plugin: 'cloud_firestore', code: 'unavailable');
      await expectLater(repo.getLibrary(), throwsA(isA<NetworkFailure>()));
      expect(stamps.lastSync('library'), isNull);
      remote.failure = null;
      expect(await repo.getLibrary(), hasLength(2));
    });

    test('une horloge reculée ne fige pas la copie locale', () {
      expect(isRecent(now.add(const Duration(hours: 1)), const Duration(minutes: 15), now), isFalse);
      expect(isRecent(now.subtract(const Duration(minutes: 1)), const Duration(minutes: 15), now), isTrue);
      expect(isRecent(null, const Duration(minutes: 15), now), isFalse);
    });
  });

  group('compteurs', () {
    late _FakeStats statsRemote;
    StatisticsRepositoryImpl statsRepository() =>
        StatisticsRepositoryImpl(statsRemote, stamps: stamps, clock: () => now);

    setUp(() => statsRemote = _FakeStats());

    test('la même liste se relit dans la copie locale pendant dix minutes', () async {
      final documents = [doc('a'), doc('b')];
      await statsRepository().getStats(documents);
      now = now.add(const Duration(minutes: 5));
      final stats = await statsRepository().getStats(documents.reversed.toList());
      expect(stats['a']?.views, 3);
      expect(statsRemote.serverReads, 1);
      expect(statsRemote.cacheReads, 1);

      now = now.add(const Duration(minutes: 6));
      await statsRepository().getStats(documents);
      expect(statsRemote.serverReads, 2);
    });

    test('une liste différente est relue sur le serveur', () async {
      await statsRepository().getStats([doc('a')]);
      await statsRepository().getStats([doc('a'), doc('b')]);
      expect(statsRemote.serverReads, 2);
      expect(statsRemote.cacheReads, 0);
    });

    test('forceRefresh ignore la copie locale', () async {
      final documents = [doc('a')];
      await statsRepository().getStats(documents);
      await statsRepository().getStats(documents, forceRefresh: true);
      expect(statsRemote.serverReads, 2);
    });

    test('une panne ne casse pas la liste : aucun compteur, sans erreur', () async {
      statsRemote.fail = true;
      expect(await statsRepository().getStats([doc('a')]), isEmpty);
    });

    test('aucune lecture pour une liste vide', () async {
      expect(await statsRepository().getStats(const []), isEmpty);
      expect(statsRemote.serverReads, 0);
    });

    test('l’empreinte ne dépend pas de l’ordre', () {
      expect(fingerprint(['a', 'b', 'c']), fingerprint(['c', 'a', 'b']));
      expect(fingerprint(['a', 'b']), isNot(fingerprint(['a', 'c'])));
    });
  });

  group('horodatages sur l’appareil', () {
    test('survivent au redémarrage et oublient les plus anciens', () async {
      SharedPreferences.setMockInitialValues({});
      final storage = await SharedPreferences.getInstance();
      final saved = SharedPreferencesSyncStamps(storage);
      await saved.markSynced('ancien', now.subtract(const Duration(days: 3)));
      await saved.markSynced('library', now);

      final reloaded = SharedPreferencesSyncStamps(storage);
      expect(reloaded.lastSync('library'), now);
      expect(reloaded.lastSync('ancien'), isNull);

      await reloaded.clear('library');
      expect(reloaded.lastSync('library'), isNull);
    });
  });

  group('profil d’un auteur', () {
    test('ses documents publics viennent du fonds, sans requête de plus', () async {
      remote.server = [
        doc('a', authorId: 'awa'),
        doc('b', authorId: 'moussa'),
        doc('c', authorId: 'awa', kind: DocumentKind.exam),
      ];
      final documents = await GetAuthorDocuments(repository()).call('awa');
      expect(documents.map((document) => document.id), ['a', 'c']);
      expect(remote.authorReads, 0);
    });

    test('si le fonds est illisible, on interroge la base', () async {
      remote.failure = FirebaseException(plugin: 'cloud_firestore', code: 'unavailable');
      final repo = repository();
      final documents = await GetAuthorDocuments(repo).call('auteur');
      expect(remote.authorReads, 1);
      expect(documents, hasLength(2));
    });
  });
}
