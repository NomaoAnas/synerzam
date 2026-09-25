import 'package:fake_cloud_firestore/fake_cloud_firestore.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/library/data/datasources/firestore_library_data_sources.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/data/datasources/publication_remote_data_source.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';

import 'support/fixtures.dart';

/// Les requêtes réelles, jouées sur une base Firestore simulée : mêmes
/// collections, mêmes champs que le site.
void main() {
  late FakeFirebaseFirestore db;

  setUp(() => db = FakeFirebaseFirestore());

  Future<void> seed(String collection, String id, Map<String, dynamic> data) =>
      db.collection(collection).doc(id).set({'id': id, 'teacherId': 'awa', 'teacherName': 'Awa Diallo', ...data});

  group('bibliothèque', () {
    test('ne lit que les documents publics, du plus récent au plus ancien', () async {
      await seed('courses', 'c1', {'title': 'Ancien', 'visibility': 'public', 'publishedAt': '2026-01-01T00:00:00Z'});
      await seed('courses', 'c2', {'title': 'Récent', 'visibility': 'public', 'publishedAt': '2026-05-01T00:00:00Z'});
      await seed('courses', 'b1', {
        'title': 'Dictionnaire',
        'docType': 'book',
        'visibility': 'public',
        'publishedAt': '2026-03-01T00:00:00Z',
      });
      await seed('courses', 'p1', {'title': 'Privé', 'visibility': 'private', 'invitationCode': 'SECRET'});
      await seed('exercises', 'e1', {
        'title': 'Bac 2025',
        'docType': 'exam',
        'exam': {'type': 'bac', 'year': 2025},
        'visibility': 'public',
        'publishedAt': '2026-04-01T00:00:00Z',
      });

      final documents = await FirestoreDocumentDataSource(db).fetchLibrary();

      expect(documents.map((document) => document.id), ['c2', 'b1', 'c1', 'e1']);
      expect(documents.any((document) => document.isPrivate), isFalse, reason: 'ni les privés, ni leur code');
      expect(documents.firstWhere((document) => document.id == 'b1').kind, DocumentKind.book);
      expect(documents.firstWhere((document) => document.id == 'e1').kind, DocumentKind.exam);
    });

    test('un document privé se lit directement, pour la page protégée par code', () async {
      await seed('exercises', 'p1', {'title': 'Devoir', 'visibility': 'private', 'invitationCode': 'ABCD'});
      final document = await FirestoreDocumentDataSource(db).fetchDocument(DocumentKind.exercise, 'p1');
      expect(document?.invitationCode, 'ABCD');
      expect(await FirestoreDocumentDataSource(db).fetchDocument(DocumentKind.course, 'absent'), isNull);
    });

    test('la correction d’un exercice se retrouve par son identifiant', () async {
      await db.collection('exercise_corrections').doc('k1').set({
        'exerciseId': 'e1',
        'visibility': 'public',
        'title': 'Correction',
        'mediaUrls': ['https://f/corr.pdf'],
        'typeFile': 'pdf',
      });
      final correction =
          await FirestoreDocumentDataSource(db).fetchCorrection(doc('e1', kind: DocumentKind.exercise, hasCorrection: true));
      expect(correction?.media.single.url, 'https://f/corr.pdf');
    });

    test('documents d’un auteur : les publics seulement pour les autres', () async {
      await seed('courses', 'c1', {'visibility': 'public', 'publishedAt': '2026-01-01T00:00:00Z'});
      await seed('exercises', 'e1', {'visibility': 'private', 'publishedAt': '2026-02-01T00:00:00Z'});
      final source = FirestoreDocumentDataSource(db);
      expect((await source.fetchByAuthor('awa', publicOnly: true)).map((d) => d.id), ['c1']);
      expect((await source.fetchByAuthor('awa', publicOnly: false)).map((d) => d.id), ['e1', 'c1']);
    });

    test('un signalement désigne la collection du document, comme le site', () async {
      await FirestoreDocumentDataSource(db).createReport(
        document: doc('b1', kind: DocumentKind.book, title: 'Livre'),
        reporterId: 'u1',
        reporterName: 'Moussa',
        reason: 'Contenu protégé',
      );
      final report = (await db.collection('reports').get()).docs.single.data();
      expect(report['contentType'], 'course');
      expect(report['contentId'], 'b1');
      expect(report['reporterId'], 'u1');
      expect(report['reason'], 'Contenu protégé');
    });
  });

  group('compteurs', () {
    test('lus par paquets de 30, dans la collection de chaque famille', () async {
      final documents = [
        for (var index = 0; index < 45; index++) doc('c$index'),
        for (var index = 0; index < 35; index++) doc('e$index', kind: DocumentKind.exam),
      ];
      for (var index = 0; index < 45; index++) {
        await db.collection('courseStatistics').doc('c$index').set({'viewsCount': index});
      }
      await db.collection('exerciseStatistics').doc('e34').set({'downloadCount': 7, 'likedBy': ['u1']});

      final stats = await FirestoreStatisticsDataSource(db).fetchStats(documents);

      expect(stats, hasLength(46));
      expect(stats['c44']?.views, 44);
      expect(stats['e34']?.downloads, 7);
      expect(stats['e34']?.isLikedBy('u1'), isTrue);
    });

    test('une vue crée le compteur s’il manque, puis l’incrémente', () async {
      final source = FirestoreStatisticsDataSource(db);
      final document = doc('c1');
      await source.increment(document, StatCounter.views);
      await source.increment(document, StatCounter.views);
      await source.increment(document, StatCounter.downloads);
      final stats = await source.fetchDocumentStats(document);
      expect(stats.views, 2);
      expect(stats.downloads, 1);
    });

    test('j’aime puis je n’aime plus : le compte revient à zéro', () async {
      final source = FirestoreStatisticsDataSource(db);
      final document = doc('e1', kind: DocumentKind.exercise);
      expect(await source.toggleLike(document, 'u1'), isTrue);
      expect((await source.fetchDocumentStats(document)).likes, 1);
      expect(await source.toggleLike(document, 'u1'), isFalse);
      final stats = await source.fetchDocumentStats(document);
      expect(stats.likes, 0);
      expect(stats.likedBy, isEmpty);
    });
  });

  group('publication', () {
    NewDocument draft({DocumentKind kind = DocumentKind.exercise}) => NewDocument(
          kind: kind,
          title: 'Exercice',
          description: '',
          discipline: Discipline.physique,
          format: DocumentFormat.pdf,
          media: const [pdf],
          visibility: DocumentVisibility.public,
          isDownloadable: true,
          author: const DocumentAuthor(id: 'awa', name: 'Awa Diallo'),
        );

    test('crée le document puis lui rattache sa correction, ensemble', () async {
      final source = FirestorePublicationDataSource(db);
      final id = await source.create(draft());
      await source.attachCorrection(
        id,
        const NewCorrection(
          title: 'Correction',
          description: '',
          discipline: Discipline.physique,
          format: DocumentFormat.pdf,
          media: [pdf],
          visibility: DocumentVisibility.public,
          authorId: 'awa',
        ),
      );

      final exercise = (await db.collection('exercises').doc(id).get()).data()!;
      final corrections = await db.collection('exercise_corrections').get();
      expect(exercise['hasCorrection'], isTrue);
      expect(exercise['correctionId'], corrections.docs.single.id);
      expect(corrections.docs.single.data()['exerciseId'], id);
    });

    test('supprimer un exercice supprime aussi sa correction', () async {
      final source = FirestorePublicationDataSource(db);
      await seed('exercises', 'e1', {'visibility': 'public'});
      await db.collection('exercise_corrections').doc('k1').set({'exerciseId': 'e1', 'teacherId': 'awa'});
      await db.collection('exercise_corrections').doc('k2').set({'exerciseId': 'autre', 'teacherId': 'awa'});

      await source.delete(doc('e1', kind: DocumentKind.exercise, authorId: 'awa'));

      expect((await db.collection('exercises').doc('e1').get()).exists, isFalse);
      expect((await db.collection('exercise_corrections').get()).docs.map((d) => d.id), ['k2']);
    });

    test('modifier écrit les champs du site et retire le code d’un document redevenu public', () async {
      final source = FirestorePublicationDataSource(db);
      await seed('courses', 'c1', {'visibility': 'private', 'invitationCode': 'ABCD', 'title': 'Avant'});
      await source.update(
        doc('c1', visibility: DocumentVisibility.private),
        const DocumentChanges(
          title: 'Après',
          description: 'Nouveau',
          visibility: DocumentVisibility.public,
          isDownloadable: false,
        ),
      );
      final data = (await db.collection('courses').doc('c1').get()).data()!;
      expect(data['title'], 'Après');
      expect(data['visibility'], 'public');
      expect(data['isDownloadable'], isFalse);
      expect(data.containsKey('invitationCode'), isFalse);
      expect(data['updatedAt'], isA<String>());
    });
  });
}
