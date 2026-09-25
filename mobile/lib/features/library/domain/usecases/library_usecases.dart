import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';

/// Cas d'usage de la bibliothèque. Chacun porte une intention de l'utilisateur
/// et ne dépend que des contrats du domaine.

/// Le fonds partagé. Un document privé ne s'ouvre qu'avec son code d'accès et
/// n'apparaît dans aucune liste ; un document personnel n'est jamais lu ici.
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
    if (!document.hasCorrection || document.correctionIncluded || !document.supportsCorrection) return null;
    return _documents.getCorrection(document);
  }
}

/// Documents publics d'un auteur, pour son profil. Ils font déjà partie du
/// fonds : on les y prend, et on n'interroge la base que si le fonds manque.
class GetAuthorDocuments {
  const GetAuthorDocuments(this._documents);
  final DocumentRepository _documents;

  Future<List<LibraryDocument>> call(String authorId) async {
    try {
      final library = await _documents.getLibrary();
      return [
        for (final document in library)
          if (document.author.id == authorId && document.visibility == DocumentVisibility.public) document,
      ];
    } catch (_) {
      return _documents.getAuthorDocuments(authorId);
    }
  }
}

class GetStats {
  const GetStats(this._statistics);
  final StatisticsRepository _statistics;

  Future<Map<String, DocumentStats>> call(List<LibraryDocument> documents, {bool forceRefresh = false}) =>
      _statistics.getStats(documents, forceRefresh: forceRefresh);
}

class GetDocumentStats {
  const GetDocumentStats(this._statistics);
  final StatisticsRepository _statistics;

  Future<DocumentStats> call(LibraryDocument document) => _statistics.getDocumentStats(document);
}

/// Un document personnel n'a pas d'audience à mesurer : son auteur seul l'ouvre.
/// Une consultation par document, par appareil et par jour : ouvrir, fermer
/// et rouvrir une fiche ne gonfle pas le compteur. L'auteur qui relit son
/// document, ou un document personnel, n'en compte aucune.
class RecordView {
  RecordView(this._statistics, this._ledger, {this.window = const Duration(hours: 24), DateTime Function()? clock})
      : _clock = clock ?? DateTime.now;

  final StatisticsRepository _statistics;
  final ViewLedger _ledger;
  final Duration window;
  final DateTime Function() _clock;

  Future<void> call(LibraryDocument document, {String? viewerId}) async {
    if (viewerId != null && viewerId == document.author.id) return;
    final key = '${document.kind.name}:${document.id}';
    final now = _clock();
    if (await _ledger.countedSince(key, now.subtract(window))) return;
    await _ledger.record(key, now);
    await _statistics.recordView(document);
  }
}

class RecordDownload {
  const RecordDownload(this._statistics);
  final StatisticsRepository _statistics;

  Future<void> call(LibraryDocument document) async {
    await _statistics.recordDownload(document);
  }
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
