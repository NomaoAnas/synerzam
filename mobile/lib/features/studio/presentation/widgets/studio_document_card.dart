import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';
import 'package:synerzam/features/studio/presentation/providers/studio_providers.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Hauteur d'une carte du Studio dans une grille de deux colonnes : la page,
/// les marges et la ligne d'actions (fixes), puis le titre et la date, qui
/// grandissent avec la taille de texte choisie sur le téléphone.
double studioCardExtent(BuildContext context) {
  final cardWidth = (MediaQuery.sizeOf(context).width - 40 - 14) / 2;
  return (cardWidth - 20) / DocumentThumb.aspectRatio + 80 + 60 * MediaQuery.textScalerOf(context).scale(1);
}

/// « Que souhaitez-vous ajouter ? » : cours, exercice, sujet ou ouvrage.
Future<DocumentKind?> pickDocumentKind(BuildContext context, {required String subtitle}) =>
    showModalBottomSheet<DocumentKind>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 4),
              child: Text(t('Que souhaitez-vous ajouter ?'), style: context.text.titleLarge),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(subtitle, style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground)),
            ),
            const SizedBox(height: 8),
            for (final (index, kind) in DocumentKind.values.indexed)
              FadeSlideIn(
                index: index,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: _KindChoice(kind: kind, onTap: () => Navigator.pop(context, kind)),
                ),
              ),
            const SizedBox(height: 12),
          ],
        ),
      ),
    );

/// Une famille de document à ajouter : pastille, nom, et une flèche qui avance.
class _KindChoice extends StatelessWidget {
  const _KindChoice({required this.kind, required this.onTap});

  final DocumentKind kind;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Pressable(
        onTap: onTap,
        scale: .97,
        builder: (context, pressed) => AnimatedContainer(
          duration: Motion.quick,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: pressed ? colors.primarySoft : colors.card,
            borderRadius: BorderRadius.circular(Radii.lg),
            border: Border.all(color: pressed ? colors.primary.withValues(alpha: .5) : colors.border),
          ),
          child: Row(
            children: [
              Container(
                width: 46,
                height: 46,
                decoration: BoxDecoration(color: colors.primarySoft, borderRadius: BorderRadius.circular(14)),
                child: Icon(kind.icon, color: colors.primaryStrong),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      switch (kind) {
                        DocumentKind.course => t('Un cours'),
                        DocumentKind.exercise => t('Un exercice'),
                        DocumentKind.exam => t('Un sujet'),
                        DocumentKind.book => t('Un ouvrage'),
                      },
                      style: context.text.titleSmall,
                    ),
                    Text(kind.tagline, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                  ],
                ),
              ),
              AnimatedSlide(
                duration: Motion.quick,
                curve: Motion.curve,
                offset: Offset(pressed ? .3 : 0, 0),
                child: Icon(Icons.arrow_forward_rounded, color: pressed ? colors.primaryStrong : colors.mutedForeground),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

enum _CardAction { open, edit, copyCode, delete }

/// Un document de l'auteur : sa page, sa diffusion, son audience et ses actions.
class StudioDocumentCard extends ConsumerWidget {
  const StudioDocumentCard({super.key, required this.document, required this.stats});

  final LibraryDocument document;
  final DocumentStats? stats;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;
    final muted = context.text.bodySmall?.copyWith(color: colors.mutedForeground);
    final (tagColor, tagBackground) = switch (document.visibility) {
      DocumentVisibility.public => (colors.success, colors.paper),
      DocumentVisibility.private => (colors.inkForeground, colors.ink),
    };

    Future<void> onAction(_CardAction action) async {
      switch (action) {
        case _CardAction.open:
          context.push(Routes.document(document));
        case _CardAction.edit:
          context.push(Routes.edit(document));
        case _CardAction.copyCode:
          await Clipboard.setData(ClipboardData(text: document.invitationCode ?? ''));
          if (context.mounted) showMessage(context, t('Code d’accès copié'));
        case _CardAction.delete:
          final confirmed = await confirmAction(
            context,
            title: t('Supprimer ce document ?'),
            message:
                document.supportsCorrection
              ? t('« {0} » sera retiré de SynerZam, avec sa correction. Cette action est définitive.', [document.title])
              : t('« {0} » sera retiré de SynerZam. Cette action est définitive.', [document.title]),
            confirmLabel: t('Supprimer'),
            destructive: true,
          );
          if (!confirmed) return;
          try {
            await ref.read(deleteDocumentProvider).call(document);
            ref.invalidate(myDocumentsProvider);
            ref.invalidate(libraryProvider);
            if (context.mounted) showMessage(context, t('Document supprimé'));
          } catch (error) {
            if (context.mounted) showError(context, error);
          }
      }
    }

    return Pressable(
      onTap: () => context.push(Routes.document(document)),
      scale: .97,
      // Le menu d'actions doit rester un bouton à part pour les lecteurs d'écran.
      mergeSemantics: false,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: colors.card,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: colors.border),
        ),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(10, 10, 4, 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Stack(
                  children: [
                    DocumentThumb(document: document, showBadges: false),
                    Positioned(
                      top: 6,
                      left: 6,
                      child: Tag(
                        label: document.visibility.label,
                        icon: document.visibility.icon,
                        color: tagColor,
                        background: tagBackground,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Text(document.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.text.titleSmall),
              ),
              const SizedBox(height: 2),
              Text(
                '${document.exam?.label() ?? document.book?.type.short ?? document.kind.label} · ${formatRelativeDate(document.publishedAt)}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: muted,
              ),
              const Spacer(),
              Row(
                children: [
                  // Les compteurs se réduisent si la carte est étroite, le menu reste entier.
                  Expanded(
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      alignment: Alignment.centerLeft,
                      child: Row(
                        children: [
                          Icon(Icons.visibility_outlined, size: 14, color: colors.mutedForeground),
                          const SizedBox(width: 3),
                          Text(formatCount(stats?.views ?? 0), style: muted),
                          const SizedBox(width: 10),
                          Icon(Icons.download_outlined, size: 14, color: colors.mutedForeground),
                          const SizedBox(width: 3),
                          Text(formatCount(stats?.downloads ?? 0), style: muted),
                        ],
                      ),
                    ),
                  ),
                  PopupMenuButton<_CardAction>(
                    tooltip: t('Actions'),
                    icon: Icon(Icons.more_horiz_rounded, color: colors.mutedForeground),
                    onSelected: onAction,
                    itemBuilder: (context) => [
                      PopupMenuItem(value: _CardAction.open, child: Text(t('Voir la fiche'))),
                      PopupMenuItem(
                        value: _CardAction.edit,
                        child: Text(t('Modifier ou changer la diffusion')),
                      ),
                      if (document.isPrivate && document.invitationCode != null)
                        PopupMenuItem(value: _CardAction.copyCode, child: Text(t('Copier le code d’accès'))),
                      PopupMenuItem(
                        value: _CardAction.delete,
                        child: Text(t('Supprimer'), style: TextStyle(color: context.colors.destructive)),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
