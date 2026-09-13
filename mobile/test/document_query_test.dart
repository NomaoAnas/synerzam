import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';

LibraryDocument _document(
  String id, {
  String title = 'Document',
  DocumentKind kind = DocumentKind.course,
  Discipline discipline = Discipline.mathematique,
  DateTime? publishedAt,
  ExamInfo? exam,
  String author = 'Awa Diallo',
}) =>
    LibraryDocument(
      id: id,
      kind: kind,
      title: title,
      description: '',
      discipline: discipline,
      format: DocumentFormat.pdf,
      visibility: DocumentVisibility.public,
      media: const [],
      isDownloadable: true,
      author: DocumentAuthor(id: 'a1', name: author),
      publishedAt: publishedAt ?? DateTime(2026, 1, 1),
      exam: exam,
    );

void main() {
  final documents = [
    _document('1', title: 'Les fonctions dérivées', publishedAt: DateTime(2026, 3, 1)),
    _document('2', title: 'Réactions chimiques', discipline: Discipline.chimie, publishedAt: DateTime(2026, 2, 1)),
    _document(
      '3',
      title: 'Bac de mathématiques',
      kind: DocumentKind.exam,
      exam: const ExamInfo(type: ExamType.bac, year: 2024),
      publishedAt: DateTime(2026, 1, 1),
    ),
    _document(
      '4',
      title: 'Interrogation de physique',
      kind: DocumentKind.exam,
      discipline: Discipline.physique,
      exam: const ExamInfo(type: ExamType.interrogation, year: 2023),
      author: 'Moussa Keïta',
    ),
  ];

  test('la recherche ignore les accents et la casse', () {
    final results = const DocumentQuery(search: 'DERIVEES').apply(documents);
    expect(results.map((document) => document.id), ['1']);
  });

  test('la recherche porte aussi sur le nom de l’auteur', () {
    final results = const DocumentQuery(search: 'keita').apply(documents);
    expect(results.map((document) => document.id), ['4']);
  });

  test('filtre par matière, type d’épreuve et année', () {
    expect(const DocumentQuery(discipline: Discipline.chimie).apply(documents).single.id, '2');
    expect(const DocumentQuery(examType: ExamType.bac).apply(documents).single.id, '3');
    expect(const DocumentQuery(year: 2023).apply(documents).single.id, '4');
  });

  test('tri par date par défaut, puis par popularité', () {
    expect(const DocumentQuery().apply(documents).first.id, '1');

    final stats = {'2': const DocumentStats(views: 40), '4': const DocumentStats(views: 12)};
    final popular = const DocumentQuery(sort: DocumentSort.popular).apply(documents, stats);
    expect(popular.take(2).map((document) => document.id), ['2', '4']);
  });

  test('copyWith retire un filtre avec null, et cleared garde le tri', () {
    const query = DocumentQuery(discipline: Discipline.chimie, sort: DocumentSort.title);
    expect(query.copyWith(discipline: null).discipline, isNull);
    expect(query.copyWith(search: 'x').discipline, Discipline.chimie);
    expect(query.activeFilterCount, 1);
    expect(query.cleared().hasFilters, isFalse);
    expect(query.cleared().sort, DocumentSort.title);
  });
}
