import 'package:synerzam/core/utils/text.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

enum DocumentSort { recent, popular, downloaded, title }

/// Coche ou décoche une valeur dans un filtre.
Set<T> toggled<T>(Set<T> values, T value) =>
    values.contains(value) ? ({...values}..remove(value)) : {...values, value};

/// Filtres et tri d'une liste de documents.
///
/// Chaque filtre retient un ensemble de valeurs, vide quand il ne restreint
/// rien : plusieurs cases d'un même filtre élargissent la liste (mathématiques
/// *ou* physique), deux filtres différents la restreignent (physique *et* PDF).
///
/// Logique pure : elle ne sait rien de l'endroit d'où viennent les documents,
/// et se teste sans base de données.
class DocumentQuery {
  const DocumentQuery({
    this.search = '',
    this.kinds = const {},
    this.disciplines = const {},
    this.formats = const {},
    this.examTypes = const {},
    this.years = const {},
    this.bookTypes = const {},
    this.sort = DocumentSort.recent,
  });

  final String search;

  /// Familles retenues : cours, exercices, sujets, ouvrages.
  final Set<DocumentKind> kinds;
  final Set<Discipline> disciplines;
  final Set<DocumentFormat> formats;
  final Set<ExamType> examTypes;
  final Set<int> years;

  /// Ouvrages : dictionnaire, roman, modèle…
  final Set<BookType> bookTypes;
  final DocumentSort sort;

  bool get hasFilters => activeFilterCount > 0;

  int get activeFilterCount =>
      (search.trim().isNotEmpty ? 1 : 0) +
      kinds.length +
      disciplines.length +
      formats.length +
      examTypes.length +
      years.length +
      bookTypes.length;

  DocumentQuery copyWith({
    String? search,
    Set<DocumentKind>? kinds,
    Set<Discipline>? disciplines,
    Set<DocumentFormat>? formats,
    Set<ExamType>? examTypes,
    Set<int>? years,
    Set<BookType>? bookTypes,
    DocumentSort? sort,
  }) =>
      DocumentQuery(
        search: search ?? this.search,
        kinds: kinds ?? this.kinds,
        disciplines: disciplines ?? this.disciplines,
        formats: formats ?? this.formats,
        examTypes: examTypes ?? this.examTypes,
        years: years ?? this.years,
        bookTypes: bookTypes ?? this.bookTypes,
        sort: sort ?? this.sort,
      );

  /// Retire les filtres, garde le tri.
  DocumentQuery cleared() => DocumentQuery(sort: sort);

  List<LibraryDocument> apply(List<LibraryDocument> documents, [Map<String, DocumentStats> stats = const {}]) {
    final term = normalizeForSearch(search.trim());

    final filtered = documents.where((document) {
      if (kinds.isNotEmpty && !kinds.contains(document.kind)) return false;
      if (disciplines.isNotEmpty && !disciplines.contains(document.discipline)) return false;
      if (formats.isNotEmpty && !formats.contains(document.format)) return false;
      if (examTypes.isNotEmpty && !examTypes.contains(document.exam?.type)) return false;
      if (years.isNotEmpty && !years.contains(document.exam?.year)) return false;
      if (bookTypes.isNotEmpty && !bookTypes.contains(document.book?.type)) return false;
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
