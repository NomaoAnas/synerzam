import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/library/data/mappers/document_mapper.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/usecases/download_document.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';

void main() {
  group('lecture', () {
    test('un ancien document réunit fichiers, liens et vidéos', () {
      final document = DocumentMapper.fromFirestore(DocumentMapper.courses, 'c1', {
        'title': 'Algèbre',
        'discipline': 'mathematique',
        'typeFile': 'pdf',
        'mediaUrls': ['https://exemple.org/a.pdf'],
        'externalLinks': ['https://drive.google.com/x', 'https://youtu.be/dQw4w9WgXcQ'],
        'youtubeLinks': ['https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
        'teacherId': 't1',
        'teacherName': 'Awa Diallo',
        'publishedAt': '2026-03-01T10:00:00.000Z',
      });

      expect(document.kind, DocumentKind.course);
      expect(document.media.map((item) => item.source), [
        MediaSource.upload,
        MediaSource.externalLink,
        MediaSource.youtube,
        MediaSource.youtube,
      ]);
      expect(document.primaryFile?.url, 'https://exemple.org/a.pdf');
      expect(document.thumbnail?.kind, ThumbnailKind.video);
      expect(document.publishedAt, DateTime.utc(2026, 3, 1, 10));
    });

    test('un exercice marqué « exam » est un sujet, avec son épreuve', () {
      final document = DocumentMapper.fromFirestore(DocumentMapper.exercises, 'e1', {
        'title': 'Bac 2024',
        'docType': 'exam',
        'exam': {'type': 'bac', 'year': '2024', 'session': 'Session principale'},
        'hasCorrection': true,
        'createdAt': Timestamp.fromDate(DateTime.utc(2025, 6, 1)),
      });

      expect(document.kind, DocumentKind.exam);
      expect(document.exam?.type, ExamType.bac);
      expect(document.exam?.year, 2024);
      expect(document.exam?.session, 'Session principale');
      expect(document.hasCorrection, isTrue);
      // Sans date de publication, on prend la date de création.
      expect(document.publishedAt.isAtSameMomentAs(DateTime.utc(2025, 6, 1)), isTrue);
      // Champs absents : valeurs par défaut sûres.
      expect(document.discipline, Discipline.autre);
      expect(document.author.name, 'Membre');
      expect(document.isDownloadable, isTrue);
    });
  });

  group('écriture', () {
    test('un nouveau sujet garde la forme du site', () {
      final data = DocumentMapper.newDocumentToFirestore(
        const NewDocument(
          kind: DocumentKind.exam,
          title: 'Devoir',
          description: '',
          discipline: Discipline.physique,
          format: DocumentFormat.pdf,
          media: [
            MediaItem(id: 'm1', source: MediaSource.upload, url: 'https://f/1', name: 'devoir.pdf', format: DocumentFormat.pdf),
            MediaItem(id: 'm2', source: MediaSource.youtube, url: 'https://youtu.be/x', name: 'Vidéo', format: DocumentFormat.video),
          ],
          visibility: DocumentVisibility.private,
          invitationCode: 'ABCD2345',
          isDownloadable: false,
          author: DocumentAuthor(id: 't1', name: 'Awa Diallo'),
          exam: ExamInfo(type: ExamType.devoir, year: 2025),
          hasCorrection: true,
          correctionIncluded: true,
        ),
        id: 'x1',
        now: '2026-01-01T00:00:00.000Z',
      );

      expect(data['docType'], 'exam');
      expect(data['exam'], {'type': 'devoir', 'year': 2025});
      expect(data['visibility'], 'private');
      expect(data['invitationCode'], 'ABCD2345');
      expect(data['teacherId'], 't1');
      expect(data['mediaUrls'], ['https://f/1']);
      expect(data['youtubeLinks'], ['https://youtu.be/x']);
      expect((data['mediaItems'] as List).first['sourceType'], 'upload');
      expect(data['correctionIncluded'], isTrue);
    });

    test('un cours n’a ni correction ni épreuve', () {
      final data = DocumentMapper.newDocumentToFirestore(
        const NewDocument(
          kind: DocumentKind.course,
          title: 'Cours',
          description: '',
          discipline: Discipline.francais,
          format: DocumentFormat.document,
          media: [],
          visibility: DocumentVisibility.public,
          isDownloadable: true,
          author: DocumentAuthor(id: 't1', name: 'A'),
        ),
        id: 'c1',
        now: '2026-01-01T00:00:00.000Z',
      );
      expect(data.containsKey('hasCorrection'), isFalse);
      expect(data.containsKey('docType'), isFalse);
      expect(data.containsKey('invitationCode'), isFalse);
    });
  });

  test('nom du fichier téléchargé', () {
    final document = DocumentMapper.fromFirestore(DocumentMapper.courses, 'c1', {'title': 'Les dérivées', 'typeFile': 'pdf'});
    const named = MediaItem(id: '1', source: MediaSource.upload, url: 'u', name: 'chapitre 2.pdf');
    const legacy = MediaItem(id: '2', source: MediaSource.upload, url: 'u', name: 'Fichier 1');
    expect(DownloadDocument.fileNameFor(document, named), 'chapitre 2.pdf');
    expect(DownloadDocument.fileNameFor(document, legacy), 'Les dérivées.pdf');
  });
}
