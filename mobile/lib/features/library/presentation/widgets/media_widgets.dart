import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/core/i18n/i18n.dart';

extension MediaItemLabels on MediaItem {
  IconData get icon {
    if (isYoutube) return Icons.smart_display_outlined;
    if (source == MediaSource.externalLink) return Icons.link_rounded;
    if (isPdf) return Icons.picture_as_pdf_outlined;
    if (isImage) return Icons.image_outlined;
    if (format == DocumentFormat.video) return Icons.play_circle_outline_rounded;
    if (format == DocumentFormat.audio) return Icons.graphic_eq_rounded;
    return Icons.description_outlined;
  }

  String get kindLabel {
    if (isYoutube) return t('Vidéo YouTube');
    if (source == MediaSource.externalLink) return t('Lien externe');
    if (isPdf) return t('Fichier PDF');
    if (isImage) return t('Image');
    if (format == DocumentFormat.video) return t('Vidéo');
    if (format == DocumentFormat.audio) return t('Audio');
    return t('Document');
  }

  /// Verbe du bouton principal.
  String get actionLabel {
    if (isYoutube || format == DocumentFormat.video) return t('Regarder');
    if (format == DocumentFormat.audio) return t('Écouter');
    if (source == MediaSource.externalLink) return t('Ouvrir le lien');
    if (isImage) return t('Voir');
    if (isPdf) return t('Lire le document');
    return t('Ouvrir le document');
  }

  IconData get actionIcon {
    if (isYoutube || format == DocumentFormat.video || format == DocumentFormat.audio) return Icons.play_arrow_rounded;
    if (source == MediaSource.externalLink) return Icons.open_in_new_rounded;
    return Icons.menu_book_rounded;
  }
}

/// Ligne d'un fichier ou d'un lien, dans la fiche d'un document.
class MediaRow extends StatelessWidget {
  const MediaRow({super.key, required this.item, required this.onTap});

  final MediaItem item;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final external = item.source != MediaSource.upload;
    return Pressable(
      onTap: onTap,
      scale: .97,
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.fromLTRB(8, 8, 12, 8),
        decoration: BoxDecoration(
          color: pressed ? colors.primarySoft : colors.card,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: pressed ? colors.primary.withValues(alpha: .4) : colors.border),
        ),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: colors.surface,
                borderRadius: BorderRadius.circular(Radii.md),
              ),
              child: Icon(item.icon, size: 21, color: colors.foreground),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleSmall),
                  Text(item.kindLabel, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                ],
              ),
            ),
            AnimatedSlide(
              duration: Motion.quick,
              curve: Motion.curve,
              offset: Offset(pressed ? .25 : 0, 0),
              child: Icon(
                external ? Icons.open_in_new_rounded : Icons.arrow_forward_rounded,
                size: 20,
                color: pressed ? colors.primaryStrong : colors.mutedForeground,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
