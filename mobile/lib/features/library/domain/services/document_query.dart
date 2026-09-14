import 'package:synerzam/core/utils/text.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

enum DocumentSort { recent, popular, downloaded, title }

/// Filtres et tri d'une liste de documents.
///
/// Logique pure : elle ne sait rien de l'endroit d'où viennent les documents,
/// et se teste sans base de données.
class DocumentQuery {
  const DocumentQuery({
    this.search = '',
    this.discipline,
    this.format,
    this.examType,
    this.year,
    this.bookType,
    this.sort = DocumentSort.recent,
  });

  final String search;
  final Discipline? discipline;
  final DocumentFormat? format;
  final ExamType? examType;
  final int? year;

  /// Ouvrages : dictionnaire, roman, modèle…
  final BookType? bookType;
  final DocumentSort sort;

  static const _unset = Object();

  bool get hasFilters =>
      search.trim().isNotEmpty ||
      discipline != null ||
      format != null ||
      examType != null ||
      year != null ||
      bookType != null;

  int get activeFilterCount =>
      (search.trim().isNotEmpty ? 1 : 0) +
      (discipline != null ? 1 : 0) +
      (format != null ? 1 : 0) +
      (examType != null ? 1 : 0) +
      (year != null ? 1 : 0) +
      (bookType != null ? 1 : 0);

  DocumentQuery copyWith({
    String? search,
    Object? discipline = _unset,
    Object? format = _unset,
    Object? examType = _unset,
    Object? year = _unset,
    Object? bookType = _unset,
    DocumentSort? sort,
  }) =>
      DocumentQuery(
        search: search ?? this.search,
        discipline: identical(discipline, _unset) ? this.discipline : discipline as Discipline?,
        format: identical(format, _unset) ? this.format : format as DocumentFormat?,
        examType: identical(examType, _unset) ? this.examType : examType as ExamType?,
        year: identical(year, _unset) ? this.year : year as int?,
        bookType: identical(bookType, _unset) ? this.bookType : bookType as BookType?,
        sort: sort ?? this.sort,
      );

  /// Retire les filtres, garde le tri.
  DocumentQuery cleared() => DocumentQuery(sort: sort);

  List<LibraryDocument> apply(List<LibraryDocument> documents, [Map<String, DocumentStats> stats = const {}]) {
    final term = normalizeForSearch(search.trim());

    final filtered = documents.where((document) {
      if (discipline != null && document.discipline != discipline) return false;
      if (format != null && document.format != format) return false;
      if (examType != null && document.exam?.type != examType) return false;
      if (year != null && document.exam?.year != year) return false;
      if (bookType != null && document.book?.type != bookType) return false;
      if (term.isEmpty) return true;
      final haystack = normalizeForSearch(
        '${document.title} ${document.description} ${document.author.name} ${document.book?.author ?? ''}',
      );
      return haystack.contains(term);
    }).toList();

    int byDate(LibraryDocument a, LibraryDocument b) => b.publishedAt.compareTo(a.publishedAt);
    int views(LibraryDocument d) => stats[d.id]?.views ?? 0;
    int downloads(LibraryDocument d) => stats[d.id]?.downloads ?? 0;

    filtered.sort(switch (sort) {
      DocumentSort.recent => byDate,
      DocumentSort.popular => (a, b) {
          final diff = views(b) - views(a);
          return diff != 0 ? diff : byDate(a, b);
        },
      DocumentSort.downloaded => (a, b) {
          final diff = downloads(b) - downloads(a);
          return diff != 0 ? diff : byDate(a, b);
        },
      DocumentSort.title => (a, b) => normalizeForSearch(a.title).compareTo(normalizeForSearch(b.title)),
    });

    return filtered;
  }
}
