import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Fonds public, partagé par l'accueil, la bibliothèque, Explorer et la recherche.
class LibraryController extends AsyncNotifier<List<LibraryDocument>> {
  @override
  Future<List<LibraryDocument>> build() => ref.watch(getLibraryProvider).call();

  /// Tirer pour actualiser : relit la base, cache ignoré, compteurs compris.
  /// Pendant la lecture, la liste affichée reste en place. Les compteurs sont
  /// relus avant de publier la liste : leur fournisseur, qui se reconstruit
  /// ensuite, les trouve alors frais dans la copie locale.
  Future<void> refresh() async {
    final next = await AsyncValue.guard(() async {
      final documents = await ref.read(getLibraryProvider).call(forceRefresh: true);
      await ref.read(getStatsProvider).call(documents, forceRefresh: true);
      return documents;
    });
    state = next;
  }
}

final libraryProvider = AsyncNotifierProvider<LibraryController, List<LibraryDocument>>(LibraryController.new);

/// Compteurs de tout le fonds, lus par paquets et gardés en cache. En cas
/// d'échec, les listes s'affichent sans eux.
class LibraryStatsController extends AsyncNotifier<Map<String, DocumentStats>> {
  @override
  Future<Map<String, DocumentStats>> build() async {
    final documents = await ref.watch(libraryProvider.future);
    return ref.read(getStatsProvider).call(documents);
  }

  /// Reporte un changement fait depuis une fiche (j'aime, téléchargement)
  /// sans relire la base.
  void patch(String documentId, DocumentStats stats) {
    final current = state.value;
    if (current == null) return;
    state = AsyncData({...current, documentId: stats});
  }
}

final libraryStatsProvider =
    AsyncNotifierProvider<LibraryStatsController, Map<String, DocumentStats>>(LibraryStatsController.new);

typedef DocumentKey = ({DocumentKind kind, String id});

/// Un document : repris du fonds s'il y est déjà, sinon lu en base
/// (c'est le cas des documents privés, absents des listes).
final documentProvider = FutureProvider.autoDispose.family<LibraryDocument, DocumentKey>((ref, key) async {
  final cached = ref
      .read(libraryProvider)
      .value
      ?.where((document) => document.id == key.id && document.kind == key.kind)
      .firstOrNull;
  if (cached != null) return cached;
  try {
    return await ref.watch(getDocumentProvider).call(key.kind, key.id);
  } catch (_) {
    // Sans connexion, la copie enregistrée pour la lecture hors ligne prend le relais.
    final saved = ref.read(offlineLibraryRepositoryProvider).find('${key.kind.name}:${key.id}');
    if (saved != null) return saved.document;
    rethrow;
  }
});

/// Correction fournie à part, ou `null`.
final correctionProvider = FutureProvider.autoDispose.family<Correction?, LibraryDocument>(
  (ref, document) => ref.watch(getCorrectionProvider).call(document),
);

/// Documents publics d'un auteur.
final authorDocumentsProvider = FutureProvider.autoDispose.family<List<LibraryDocument>, String>(
  (ref, authorId) => ref.watch(getAuthorDocumentsProvider).call(authorId),
);

/// Compteurs d'un document, avec « J'aime » instantané.
///
/// Ceux du fonds, déjà en mémoire, servent directement : ouvrir une fiche ne
/// coûte alors aucune lecture. Un document hors du fonds (privé) est lu à part.
class DocumentStatsController extends AsyncNotifier<DocumentStats> {
  DocumentStatsController(this.document);

  final LibraryDocument document;

  @override
  Future<DocumentStats> build() async {
    final known = ref.read(libraryStatsProvider).value;
    final inLibrary = ref.read(libraryProvider).value?.contains(document) ?? false;
    if (known != null && inLibrary) return known[document.id] ?? DocumentStats.empty;
    return ref.watch(getDocumentStatsProvider).call(document);
  }

  void _publish(DocumentStats stats) {
    state = AsyncData(stats);
    ref.read(libraryStatsProvider.notifier).patch(document.id, stats);
  }

  /// L'écran change tout de suite ; en cas d'échec, on revient en arrière.
  Future<void> toggleLike(String userId) async {
    final previous = state.value ?? DocumentStats.empty;
    final liked = !previous.isLikedBy(userId);
    _publish(previous.copyWith(
      likes: max(0, previous.likes + (liked ? 1 : -1)),
      likedBy: liked ? {...previous.likedBy, userId} : ({...previous.likedBy}..remove(userId)),
    ));
    try {
      await ref.read(toggleLikeProvider).call(document, userId);
    } catch (_) {
      _publish(previous);
      rethrow;
    }
  }

  void recordDownload() {
    final current = state.value;
    if (current != null) _publish(current.copyWith(downloads: current.downloads + 1));
  }
}

final documentStatsProvider =
    AsyncNotifierProvider.autoDispose.family<DocumentStatsController, DocumentStats, LibraryDocument>(
  DocumentStatsController.new,
);

/// Documents privés déverrouillés pendant la session, avec leur code.
class UnlockedDocuments extends Notifier<Set<String>> {
  @override
  Set<String> build() => {};

  void unlock(String id) => state = {...state, id};
}

final unlockedDocumentsProvider = NotifierProvider<UnlockedDocuments, Set<String>>(UnlockedDocuments.new);

/// Documents de même matière et de même famille : « Dans la même matière ».
List<LibraryDocument> similarDocuments(List<LibraryDocument> library, LibraryDocument document, {int limit = 10}) {
  final sameKind = library.where((other) => other.id != document.id && other.discipline == document.discipline);
  return [
    ...sameKind.where((other) => other.kind == document.kind),
    ...sameKind.where((other) => other.kind != document.kind),
  ].take(limit).toList();
}
