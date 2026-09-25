import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Document de test, avec des valeurs par défaut réalistes.
LibraryDocument doc(
  String id, {
  DocumentKind kind = DocumentKind.course,
  String? title,
  Discipline discipline = Discipline.mathematique,
  DocumentVisibility visibility = DocumentVisibility.public,
  String authorId = 'auteur',
  String authorName = 'Awa Diallo',
  DateTime? publishedAt,
  bool hasCorrection = false,
  ExamInfo? exam,
  BookInfo? book,
  List<MediaItem> media = const [],
  String description = '',
}) =>
    LibraryDocument(
      id: id,
      kind: kind,
      title: title ?? 'Document $id',
      description: description,
      discipline: discipline,
      format: DocumentFormat.pdf,
      visibility: visibility,
      media: media,
      isDownloadable: true,
      author: DocumentAuthor(id: authorId, name: authorName),
      publishedAt: publishedAt ?? DateTime(2026, 1, 1),
      hasCorrection: hasCorrection,
      exam: exam ?? (kind == DocumentKind.exam ? const ExamInfo(type: ExamType.bac, year: 2025) : null),
      book: book ?? (kind == DocumentKind.book ? const BookInfo(type: BookType.livre) : null),
    );

const pdf = MediaItem(
  id: 'm1',
  source: MediaSource.upload,
  url: 'https://exemple.org/cours.pdf',
  name: 'cours.pdf',
  format: DocumentFormat.pdf,
);
