import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Clé d'un document dans l'historique : « famille:identifiant ».
String historyKeyOf(LibraryDocument document) => '${document.kind.name}:${document.id}';

/// Documents ouverts récemment ; l'écran se met à jour à chaque lecture.
class ReadingHistoryController extends Notifier<List<String>> {
  @override
  List<String> build() => ref.watch(readingHistoryRepositoryProvider).recent();

  Future<void> record(LibraryDocument document) async {
    final key = historyKeyOf(document);
    if (state.firstOrNull == key) return;
    await ref.read(readingHistoryRepositoryProvider).record(key);
    state = ref.read(readingHistoryRepositoryProvider).recent();
  }

  Future<void> clear() async {
    await ref.read(readingHistoryRepositoryProvider).clear();
    state = const [];
  }
}

final readingHistoryProvider = NotifierProvider<ReadingHistoryController, List<String>>(ReadingHistoryController.new);

/// Documents du fonds ouverts récemment, dans l'ordre de lecture. Un document
/// retiré ou devenu privé disparaît simplement de la liste.
List<LibraryDocument> recentDocuments(List<LibraryDocument> library, List<String> keys, {int limit = 10}) {
  final byKey = {for (final document in library) historyKeyOf(document): document};
  return [
    for (final key in keys)
      if (byKey[key] != null) byKey[key]!,
  ].take(limit).toList();
}

/// Recherches récentes.
class SearchHistoryController extends Notifier<List<String>> {
  @override
  List<String> build() => ref.watch(searchHistoryRepositoryProvider).recent();

  Future<void> record(String term) async {
    await ref.read(searchHistoryRepositoryProvider).record(term);
    state = ref.read(searchHistoryRepositoryProvider).recent();
  }

  Future<void> remove(String term) async {
    await ref.read(searchHistoryRepositoryProvider).remove(term);
    state = ref.read(searchHistoryRepositoryProvider).recent();
  }

  Future<void> clear() async {
    await ref.read(searchHistoryRepositoryProvider).clear();
    state = const [];
  }
}

final searchHistoryProvider = NotifierProvider<SearchHistoryController, List<String>>(SearchHistoryController.new);
