import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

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
    if (isYoutube) return 'Vidéo YouTube';
    if (source == MediaSource.externalLink) return 'Lien externe';
    if (isPdf) return 'Fichier PDF';
    if (isImage) return 'Image';
    if (format == DocumentFormat.video) return 'Vidéo';
    if (format == DocumentFormat.audio) return 'Audio';
    return 'Document';
  }

  /// Verbe du bouton principal.
  String get actionLabel {
    if (isYoutube || format == DocumentFormat.video) return 'Regarder';
    if (format == DocumentFormat.audio) return 'Écouter';
    if (source == MediaSource.externalLink) return 'Ouvrir le lien';
    if (isImage) return 'Voir';
    if (isPdf) return 'Lire';
    return 'Ouvrir';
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
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(Radii.md),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 4),
        child: Row(
          children: [
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: colors.surface,
                borderRadius: BorderRadius.circular(Radii.md),
                border: Border.all(color: colors.border),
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
            Icon(external ? Icons.open_in_new_rounded : Icons.chevron_right_rounded, size: 20, color: colors.mutedForeground),
          ],
        ),
      ),
    );
  }
}
