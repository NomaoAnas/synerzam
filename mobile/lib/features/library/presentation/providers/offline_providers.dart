import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/offline_library.dart';

export 'package:synerzam/features/library/domain/repositories/offline_library.dart';
export 'package:synerzam/features/library/domain/usecases/save_for_offline.dart' show canSaveOffline;

/// État de la bibliothèque hors ligne : les documents enregistrés, et
/// l'avancement de ceux en cours d'enregistrement.
class OfflineState {
  const OfflineState({this.saved = const [], this.progress = const {}});

  final List<SavedDocument> saved;

  /// Enregistrements en cours, de 0 à 1, par clé de document.
  final Map<String, double> progress;

  SavedDocument? find(LibraryDocument document) =>
      saved.where((entry) => entry.key == offlineKeyOf(document)).firstOrNull;

  int get totalBytes => saved.fold(0, (sum, entry) => sum + entry.bytes);

  OfflineState copyWith({List<SavedDocument>? saved, Map<String, double>? progress}) =>
      OfflineState(saved: saved ?? this.saved, progress: progress ?? this.progress);
}

class OfflineController extends Notifier<OfflineState> {
  @override
  OfflineState build() => OfflineState(saved: ref.watch(offlineLibraryRepositoryProvider).all());

  OfflineLibrary get _library => ref.read(offlineLibraryRepositoryProvider);

  Future<void> save(LibraryDocument document) async {
    final key = offlineKeyOf(document);
    if (state.progress.containsKey(key)) return;
    state = state.copyWith(progress: {...state.progress, key: 0});
    try {
      await ref.read(saveForOfflineProvider).call(
            document,
            onProgress: (fraction) => state = state.copyWith(progress: {...state.progress, key: fraction}),
          );
      state = OfflineState(saved: _library.all(), progress: {...state.progress}..remove(key));
    } catch (_) {
      state = state.copyWith(progress: {...state.progress}..remove(key));
      rethrow;
    }
  }

  Future<void> remove(String key) async {
    await _library.remove(key);
    state = state.copyWith(saved: _library.all());
  }
}

final offlineProvider = NotifierProvider<OfflineController, OfflineState>(OfflineController.new);
