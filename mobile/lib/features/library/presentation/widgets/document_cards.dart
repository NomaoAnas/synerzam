import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Carte verticale d'un rayon : la page, puis le titre et la matière.
class DocumentCard extends StatelessWidget {
  const DocumentCard({super.key, required this.document, this.stats, this.width = 138, this.onTap});

  final LibraryDocument document;
  final DocumentStats? stats;
  final double width;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final tint = document.discipline.colorFor(Theme.of(context).brightness);
    return SizedBox(
      width: width,
      child: Pressable(
        onTap: onTap ?? () => context.push(Routes.document(document)),
        scale: .95,
        child: Padding(
          padding: const EdgeInsets.all(4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              DocumentThumb(document: document),
              const SizedBox(height: 10),
              Text(
                document.title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: context.text.titleSmall?.copyWith(height: 1.25),
              ),
              const SizedBox(height: 4),
              Row(
                children: [
                  Icon(document.discipline.icon, size: 13, color: tint),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Text(
                      document.exam?.label() ?? document.discipline.label,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                    ),
                  ),
                  if (stats != null && stats!.views > 0) ...[
                    Icon(Icons.visibility_outlined, size: 12, color: colors.mutedForeground),
                    const SizedBox(width: 3),
                    Text(formatCount(stats!.views), style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                  ],
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Ligne de liste : vignette à gauche, informations à droite.
class DocumentTile extends StatelessWidget {
  const DocumentTile({super.key, required this.document, this.stats, this.trailing, this.onTap, this.showAuthor = true});

  final LibraryDocument document;
  final DocumentStats? stats;
  final Widget? trailing;
  final VoidCallback? onTap;
  final bool showAuthor;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final tint = document.discipline.colorFor(Theme.of(context).brightness);
    final exam = document.exam;
    return Pressable(
      onTap: onTap ?? () => context.push(Routes.document(document)),
      scale: .98,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            DocumentThumb(document: document, width: 68, showBadges: false),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Icon(document.discipline.icon, size: 14, color: tint),
                      const SizedBox(width: 5),
                      Flexible(
                        child: Text(
                          document.discipline.label,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: context.text.labelMedium?.copyWith(color: tint),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Text(
                    document.title,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.titleMedium?.copyWith(height: 1.25),
                  ),
                  if (showAuthor) ...[
                    const SizedBox(height: 3),
                    Text(
                      '${document.author.name} · ${formatRelativeDate(document.publishedAt)}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                    ),
                  ],
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: [
                      Tag(
                        label: exam?.label() ?? document.book?.type.short ?? document.kind.label,
                        icon: document.book?.type.icon ?? document.kind.icon,
                      ),
                      Tag(label: document.format.label, icon: document.format.icon),
                      if (document.hasCorrection && document.supportsCorrection)
                        Tag(
                          label: t('Corrigé'),
                          icon: Icons.check_rounded,
                          color: colors.success,
                          background: colors.success.withValues(alpha: .1),
                        ),
                      if (document.visibility != DocumentVisibility.public)
                        Tag(label: document.visibility.label, icon: document.visibility.icon),
                      if (stats != null && (stats!.views > 0 || stats!.downloads > 0)) _Counters(stats: stats!),
                    ],
                  ),
                ],
              ),
            ),
            ?trailing,
          ],
        ),
      ),
    );
  }
}

class _Counters extends StatelessWidget {
  const _Counters({required this.stats});

  final DocumentStats stats;

  @override
  Widget build(BuildContext context) {
    final muted = context.colors.mutedForeground;
    final style = context.text.bodySmall?.copyWith(color: muted);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        const SizedBox(width: 2),
        Icon(Icons.visibility_outlined, size: 13, color: muted),
        const SizedBox(width: 3),
        Text(formatCount(stats.views), style: style),
        const SizedBox(width: 8),
        Icon(Icons.download_outlined, size: 13, color: muted),
        const SizedBox(width: 3),
        Text(formatCount(stats.downloads), style: style),
      ],
    );
  }
}

/// Rayon horizontal de documents.
class DocumentShelf extends StatelessWidget {
  const DocumentShelf({super.key, required this.documents, this.stats = const {}, this.cardWidth = 138});

  final List<LibraryDocument> documents;
  final Map<String, DocumentStats> stats;
  final double cardWidth;

  /// Hauteur d'un rayon : la page, puis deux lignes de titre et la matière,
  /// qui grandissent avec la taille de texte choisie sur le téléphone.
  static double heightFor(BuildContext context, double cardWidth) =>
      (cardWidth - 8) / DocumentThumb.aspectRatio + 26 + 68 * MediaQuery.textScalerOf(context).scale(1);

  @override
  Widget build(BuildContext context) {
    final height = heightFor(context, cardWidth);
    return SizedBox(
      height: height,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        itemCount: documents.length,
        separatorBuilder: (_, _) => const SizedBox(width: 8),
        itemBuilder: (context, index) => FadeSlideIn(
          index: index,
          child: DocumentCard(document: documents[index], stats: stats[documents[index].id], width: cardWidth),
        ),
      ),
    );
  }
}

/// Rayon en cours de chargement, à la forme exacte des cartes.
class DocumentShelfSkeleton extends StatelessWidget {
  const DocumentShelfSkeleton({super.key, this.cardWidth = 138});

  final double cardWidth;

  @override
  Widget build(BuildContext context) {
    final pageHeight = (cardWidth - 8) / DocumentThumb.aspectRatio;
    return SizedBox(
      height: DocumentShelf.heightFor(context, cardWidth),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        physics: const NeverScrollableScrollPhysics(),
        padding: const EdgeInsets.symmetric(horizontal: 20),
        itemCount: 5,
        separatorBuilder: (_, _) => const SizedBox(width: 16),
        itemBuilder: (context, index) => SizedBox(
          width: cardWidth - 8,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Skeleton(height: pageHeight, radius: 6),
              const SizedBox(height: 12),
              const Skeleton.line(),
              const SizedBox(height: 6),
              Skeleton.line(width: cardWidth * .6),
              const SizedBox(height: 8),
              Skeleton.line(width: cardWidth * .45, height: 10),
            ],
          ),
        ),
      ),
    );
  }
}

/// Liste en cours de chargement, à la forme des lignes.
class DocumentListSkeleton extends StatelessWidget {
  const DocumentListSkeleton({super.key, this.count = 6});

  final int count;

  @override
  Widget build(BuildContext context) => SkeletonScope(
        child: Column(
          children: [
            for (var index = 0; index < count; index++)
              const Padding(
                padding: EdgeInsets.symmetric(horizontal: 20, vertical: 12),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Skeleton(width: 68, height: 94, radius: 6),
                    SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Skeleton.line(width: 90, height: 10),
                          SizedBox(height: 10),
                          Skeleton.line(),
                          SizedBox(height: 6),
                          Skeleton.line(width: 160),
                          SizedBox(height: 14),
                          Row(children: [Skeleton(width: 56, height: 18), SizedBox(width: 6), Skeleton(width: 44, height: 18)]),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
          ],
        ),
      );
}
