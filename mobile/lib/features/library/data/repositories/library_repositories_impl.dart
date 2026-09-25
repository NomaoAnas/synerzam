import 'package:synerzam/core/data/error_mapping.dart';
import 'package:synerzam/core/data/sync_stamps.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';

/// Dépôt de la bibliothèque : cache à deux étages, et traduction des erreurs.
///
/// L'accueil, les rayons, la recherche et Explorer lisent tous le même fonds.
/// 1. En mémoire, il sert pendant [memoryDuration] sans rien relire.
/// 2. Au-delà, et après un redémarrage, la copie gardée sur l'appareil sert
///    tant que la dernière lecture sur le serveur date de moins de
///    [serverInterval] : aucune lecture facturée.
/// Passé ce délai, ou quand l'utilisateur tire pour actualiser, on relit le
/// serveur. Plusieurs écrans qui demandent le fonds au même moment partagent
/// une seule requête.
class DocumentRepositoryImpl implements DocumentRepository {
  DocumentRepositoryImpl(
    this._remote, {
    SyncStamps? stamps,
    this.memoryDuration = const Duration(minutes: 5),
    this.serverInterval = const Duration(minutes: 15),
    DateTime Function()? clock,
  })  : _stamps = stamps ?? MemorySyncStamps(),
        _clock = clock ?? DateTime.now;

  final DocumentRemoteDataSource _remote;
  final SyncStamps _stamps;
  final Duration memoryDuration;
  final Duration serverInterval;
  final DateTime Function() _clock;

  static const _libraryKey = 'library';

  List<LibraryDocument>? _library;
  DateTime? _loadedAt;
  Future<List<LibraryDocument>>? _pending;

  @override
  Future<List<LibraryDocument>> getLibrary({bool forceRefresh = false}) {
    final loadedAt = _loadedAt;
    final fresh = loadedAt != null && _clock().difference(loadedAt) < memoryDuration;
    if (!forceRefresh && fresh && _library != null) return Future.value(_library);

    return _pending ??= _load(forceRefresh: forceRefresh).then((documents) {
      _library = documents;
      _loadedAt = _clock();
      return documents;
    }).whenComplete(() => _pending = null);
  }

  Future<List<LibraryDocument>> _load({required bool forceRefresh}) async {
    if (!forceRefresh && isRecent(_stamps.lastSync(_libraryKey), serverInterval, _clock())) {
      try {
        final cached = await _remote.fetchLibrary(fromCache: true);
        if (cached.isNotEmpty) return cached;
      } catch (_) {
        // Copie absente ou illisible : on passe au serveur.
      }
    }
    final documents = await guard(_remote.fetchLibrary);
    await _stamps.markSynced(_libraryKey, _clock());
    return documents;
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

  /// Vide le cache : après une publication, une modification ou une suppression,
  /// la prochaine lecture repart du serveur.
  void invalidate() {
    _library = null;
    _loadedAt = null;
    _stamps.clear(_libraryKey);
  }
}

class StatisticsRepositoryImpl implements StatisticsRepository {
  StatisticsRepositoryImpl(
    this._remote, {
    SyncStamps? stamps,
    this.serverInterval = const Duration(minutes: 10),
    DateTime Function()? clock,
  })  : _stamps = stamps ?? MemorySyncStamps(),
        _clock = clock ?? DateTime.now;

  final StatisticsRemoteDataSource _remote;
  final SyncStamps _stamps;

  /// Les compteurs bougent sans cesse, mais leur exactitude à la minute près
  /// n'a pas d'importance : on les relit au plus toutes les dix minutes.
  final Duration serverInterval;
  final DateTime Function() _clock;

  @override
  Future<Map<String, DocumentStats>> getStats(List<LibraryDocument> documents, {bool forceRefresh = false}) async {
    if (documents.isEmpty) return const {};
    // La copie locale ne vaut que pour exactement la même liste de documents.
    final key = 'stats.${fingerprint(documents.map((document) => '${document.kind.name}:${document.id}'))}';
    if (!forceRefresh && isRecent(_stamps.lastSync(key), serverInterval, _clock())) {
      try {
        return await _remote.fetchStats(documents, fromCache: true);
      } catch (_) {}
    }
    // Les compteurs sont un agrément : leur absence ne doit pas casser une liste.
    try {
      final stats = await _remote.fetchStats(documents);
      await _stamps.markSynced(key, _clock());
      return stats;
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

/// `true` si [stamp] date de moins de [interval] (et pas du futur : une
/// horloge du téléphone reculée ne doit pas figer la copie locale).
bool isRecent(DateTime? stamp, Duration interval, DateTime now) {
  if (stamp == null) return false;
  final age = now.difference(stamp);
  return !age.isNegative && age < interval;
}

/// Empreinte stable d'un ensemble de clés, indépendante de leur ordre
/// (FNV-1a sur 32 bits) : la même liste donne la même empreinte d'une
/// session à l'autre.
String fingerprint(Iterable<String> keys) {
  final sorted = keys.toList()..sort();
  var hash = 0x811c9dc5;
  for (final unit in sorted.join('|').codeUnits) {
    hash ^= unit;
    hash = (hash * 0x01000193) & 0xffffffff;
  }
  return hash.toRadixString(16);
}
