import 'package:synerzam/core/data/error_mapping.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';

/// Dépôt de la bibliothèque : cache court, et traduction des erreurs.
///
/// L'accueil, les rayons, la recherche et Explorer lisent tous le même fonds :
/// on le garde deux minutes en mémoire plutôt que de le relire à chaque écran.
class DocumentRepositoryImpl implements DocumentRepository {
  DocumentRepositoryImpl(this._remote, {this.cacheDuration = const Duration(minutes: 2)});

  final DocumentRemoteDataSource _remote;
  final Duration cacheDuration;

  List<LibraryDocument>? _library;
  DateTime? _loadedAt;
  Future<List<LibraryDocument>>? _pending;

  @override
  Future<List<LibraryDocument>> getLibrary({bool forceRefresh = false}) {
    final fresh = _loadedAt != null && DateTime.now().difference(_loadedAt!) < cacheDuration;
    if (!forceRefresh && fresh && _library != null) return Future.value(_library);

    // Plusieurs écrans qui demandent le fonds au même moment partagent la requête.
    return _pending ??= guard(_remote.fetchLibrary).then((documents) {
      _library = documents;
      _loadedAt = DateTime.now();
      return documents;
    }).whenComplete(() => _pending = null);
  }

  @override
  Future<LibraryDocument> getDocument(DocumentKind kind, String id) => guard(() async {
        final document = await _remote.fetchDocument(kind, id);
        if (document == null) throw const NotFoundFailure();
        return document;
      });

  @override
  Future<Correction?> getCorrection(LibraryDocument exercise) => guard(() => _remote.fetchCorrection(exercise));

  @override
  Future<List<LibraryDocument>> getAuthorDocuments(String authorId, {bool asAuthor = false}) =>
      guard(() => _remote.fetchByAuthor(authorId, publicOnly: !asAuthor));

  @override
  Future<void> reportDocument({
    required LibraryDocument document,
    required String reporterId,
    required String reporterName,
    required String reason,
  }) =>
      guard(() => _remote.createReport(
            document: document,
            reporterId: reporterId,
            reporterName: reporterName,
            reason: reason,
          ));

  /// Vide le cache : après une publication, une modification ou une suppression.
  void invalidate() {
    _library = null;
    _loadedAt = null;
  }
}

class StatisticsRepositoryImpl implements StatisticsRepository {
  StatisticsRepositoryImpl(this._remote);

  final StatisticsRemoteDataSource _remote;

  @override
  Future<Map<String, DocumentStats>> getStats(List<LibraryDocument> documents) async {
    if (documents.isEmpty) return const {};
    // Les compteurs sont un agrément : leur absence ne doit pas casser une liste.
    try {
      return await _remote.fetchStats(documents);
    } catch (_) {
      return const {};
    }
  }

  @override
  Future<DocumentStats> getDocumentStats(LibraryDocument document) => guard(() => _remote.fetchDocumentStats(document));

  @override
  Future<void> recordView(LibraryDocument document) async {
    // Une consultation perdue n'a pas à interrompre la lecture.
    try {
      await _remote.increment(document, StatCounter.views);
    } catch (_) {}
  }

  @override
  Future<void> recordDownload(LibraryDocument document) async {
    try {
      await _remote.increment(document, StatCounter.downloads);
    } catch (_) {}
  }

  @override
  Future<bool> toggleLike(LibraryDocument document, String userId) =>
      guard(() => _remote.toggleLike(document, userId));
}
