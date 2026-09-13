import 'dart:math';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Fonds public, partagé par l'accueil, la bibliothèque, Explorer et la recherche.
class LibraryController extends AsyncNotifier<List<LibraryDocument>> {
  @override
  Future<List<LibraryDocument>> build() => ref.watch(getLibraryProvider).call();

  /// Tirer pour actualiser : relit la base, cache ignoré.
  Future<void> refresh() async {
    final next = await AsyncValue.guard(() => ref.read(getLibraryProvider).call(forceRefresh: true));
    state = next;
    ref.invalidate(libraryStatsProvider);
  }
}

final libraryProvider = AsyncNotifierProvider<LibraryController, List<LibraryDocument>>(LibraryController.new);

/// Compteurs de tout le fonds. En cas d'échec, les listes s'affichent sans eux.
final libraryStatsProvider = FutureProvider<Map<String, DocumentStats>>((ref) async {
  final documents = await ref.watch(libraryProvider.future);
  return ref.watch(getStatsProvider).call(documents);
});

typedef DocumentKey = ({DocumentKind kind, String id});

/// Un document : repris du fonds s'il y est déjà, sinon lu en base
/// (c'est le cas des documents privés, absents des listes).
final documentProvider = FutureProvider.autoDispose.family<LibraryDocument, DocumentKey>((ref, key) async {
  final cached = ref.read(libraryProvider).value?.where((document) => document.id == key.id).firstOrNull;
  if (cached != null) return cached;
  return ref.watch(getDocumentProvider).call(key.kind, key.id);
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
class DocumentStatsController extends AsyncNotifier<DocumentStats> {
  DocumentStatsController(this.document);

  final LibraryDocument document;

  @override
  Future<DocumentStats> build() => ref.watch(getDocumentStatsProvider).call(document);

  /// L'écran change tout de suite ; en cas d'échec, on revient en arrière.
  Future<void> toggleLike(String userId) async {
    final previous = state.value ?? DocumentStats.empty;
    final liked = !previous.isLikedBy(userId);
    state = AsyncData(previous.copyWith(
      likes: max(0, previous.likes + (liked ? 1 : -1)),
      likedBy: liked ? {...previous.likedBy, userId} : ({...previous.likedBy}..remove(userId)),
    ));
    try {
      await ref.read(toggleLikeProvider).call(document, userId);
    } catch (_) {
      state = AsyncData(previous);
      rethrow;
    }
  }

  void recordDownload() {
    final current = state.value;
    if (current != null) state = AsyncData(current.copyWith(downloads: current.downloads + 1));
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
