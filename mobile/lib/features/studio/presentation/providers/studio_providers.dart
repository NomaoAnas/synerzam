import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Documents de l'utilisateur connecté, privés compris.
final myDocumentsProvider = FutureProvider.autoDispose<List<LibraryDocument>>((ref) async {
  final user = ref.watch(currentUserProvider);
  if (user == null) return const [];
  return ref.watch(getMyDocumentsProvider).call(user.id);
});

/// Audience de ces documents.
final myStatsProvider = FutureProvider.autoDispose<Map<String, DocumentStats>>((ref) async {
  final documents = await ref.watch(myDocumentsProvider.future);
  return ref.watch(getStatsProvider).call(documents);
});
