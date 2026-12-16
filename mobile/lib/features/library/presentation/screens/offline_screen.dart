import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/presentation/providers/offline_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Documents hors ligne : ce qui est gardé sur le téléphone, lisible sans
/// connexion, et la place que cela occupe.
class OfflineScreen extends ConsumerWidget {
  const OfflineScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;
    final offline = ref.watch(offlineProvider);
    final saved = offline.saved;

    Future<void> remove(SavedDocument entry) async {
      final confirmed = await confirmAction(
        context,
        title: t('Retirer ce document ?'),
        message: t('« {0} » ne sera plus lisible sans connexion. Vous pourrez l’enregistrer à nouveau.', [entry.document.title]),
        confirmLabel: t('Retirer'),
        destructive: true,
      );
      if (!confirmed) return;
      await ref.read(offlineProvider.notifier).remove(entry.key);
      if (context.mounted) showMessage(context, t('Document retiré · {0} libérés', [formatFileSize(entry.bytes)]));
    }

    return Scaffold(
      appBar: AppBar(title: Text(t('Hors ligne'))),
      body: saved.isEmpty
          ? EmptyState(
              icon: Icons.download_for_offline_outlined,
              title: t('Aucun document hors ligne'),
              message: t('Sur la fiche d’un document, touchez « Enregistrer » pour pouvoir le lire sans connexion.'),
              actionLabel: t('Parcourir la bibliothèque'),
              onAction: () => context.go(Routes.library),
            )
          : ListView(
              padding: const EdgeInsets.only(bottom: 32),
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
                  child: Panel(
                    color: colors.surface,
                    child: Row(
                      children: [
                        Icon(Icons.offline_pin_rounded, color: colors.success),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                plural(saved.length, 'document lisible sans connexion', 'documents lisibles sans connexion'),
                                style: context.text.titleSmall,
                              ),
                              Text(
                                t('{0} sur ce téléphone', [formatFileSize(offline.totalBytes)]),
                                style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                for (final (index, entry) in saved.indexed) ...[
                  if (index > 0) const Divider(indent: 104, endIndent: 20),
                  FadeSlideIn(
                    index: index,
                    child: DocumentTile(
                      document: entry.document,
                      showAuthor: false,
                      onTap: () => context.push(Routes.document(entry.document)),
                      trailing: AppIconButton(
                        icon: Icons.delete_outline_rounded,
                        tooltip: t('Retirer'),
                        size: 40,
                        onPressed: () => remove(entry),
                      ),
                    ),
                  ),
                ],
              ],
            ),
    );
  }
}
