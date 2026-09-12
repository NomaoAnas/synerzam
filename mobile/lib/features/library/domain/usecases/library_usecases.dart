import 'package:rabanet/features/library/domain/entities/library_document.dart';
import 'package:rabanet/features/library/domain/repositories/library_repositories.dart';

/// Cas d'usage de la bibliothèque. Chacun porte une intention de l'utilisateur
/// et ne dépend que des contrats du domaine.

/// Le fonds public : un document privé ne s'ouvre qu'avec son code d'accès,
/// il n'apparaît donc dans aucune liste.
class GetLibrary {
  const GetLibrary(this._documents);
  final DocumentRepository _documents;

  Future<List<LibraryDocument>> call({bool forceRefresh = false}) async {
    final documents = await _documents.getLibrary(forceRefresh: forceRefresh);
    return documents.where((document) => !document.isPrivate).toList();
  }
}

class GetDocument {
  const GetDocument(this._documents);
  final DocumentRepository _documents;

  Future<LibraryDocument> call(DocumentKind kind, String id) => _documents.getDocument(kind, id);
}

class GetCorrection {
  const GetCorrection(this._documents);
  final DocumentRepository _documents;

  Future<Correction?> call(LibraryDocument document) async {
    if (!document.hasCorrection || document.correctionIncluded || document.isCourse) return null;
    return _documents.getCorrection(document.id);
  }
}

class GetAuthorDocuments {
  const GetAuthorDocuments(this._documents);
  final DocumentRepository _documents;

  Future<List<LibraryDocument>> call(String authorId) => _documents.getAuthorDocuments(authorId);
}

class GetStats {
  const GetStats(this._statistics);
  final StatisticsRepository _statistics;

  Future<Map<String, DocumentStats>> call(List<LibraryDocument> documents) => _statistics.getStats(documents);
}

class GetDocumentStats {
  const GetDocumentStats(this._statistics);
  final StatisticsRepository _statistics;

  Future<DocumentStats> call(LibraryDocument document) => _statistics.getDocumentStats(document);
}

class RecordView {
  const RecordView(this._statistics);
  final StatisticsRepository _statistics;

  Future<void> call(LibraryDocument document) => _statistics.recordView(document);
}

class RecordDownload {
  const RecordDownload(this._statistics);
  final StatisticsRepository _statistics;

  Future<void> call(LibraryDocument document) => _statistics.recordDownload(document);
}

class ToggleLike {
  const ToggleLike(this._statistics);
  final StatisticsRepository _statistics;

  Future<bool> call(LibraryDocument document, String userId) => _statistics.toggleLike(document, userId);
}

class ReportDocument {
  const ReportDocument(this._documents);
  final DocumentRepository _documents;

  Future<void> call({
    required LibraryDocument document,
    required String reporterId,
    required String reporterName,
    required String reason,
  }) =>
      _documents.reportDocument(
        document: document,
        reporterId: reporterId,
        reporterName: reporterName,
        reason: reason,
      );
}
