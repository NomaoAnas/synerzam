import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Vignette d'un document, au format d'une page.
///
/// La première page réelle quand elle existe ; sinon une page composée
/// (matière, famille, titre, lignes de texte), pour que chaque document
/// ressemble à ce qu'il est : un document, pas une icône.
class DocumentThumb extends StatelessWidget {
  const DocumentThumb({super.key, required this.document, this.width, this.showBadges = true, this.heroTag});

  final LibraryDocument document;
  final double? width;
  final bool showBadges;
  final Object? heroTag;

  /// Proportion d'une feuille A4, légèrement arrondie.
  static const aspectRatio = 0.72;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final thumbnail = document.thumbnail;

    Widget page = LayoutBuilder(
      builder: (context, constraints) {
        final pageWidth = constraints.maxWidth;
        return Stack(
          fit: StackFit.expand,
          children: [
            if (thumbnail == null)
              _ComposedPage(document: document, width: pageWidth)
            else
              CachedNetworkImage(
                imageUrl: thumbnail.url,
                fit: thumbnail.kind == ThumbnailKind.video ? BoxFit.cover : BoxFit.cover,
                alignment: Alignment.topCenter,
                memCacheWidth: (pageWidth * MediaQuery.devicePixelRatioOf(context)).round().clamp(120, 900),
                fadeInDuration: Motion.medium,
                placeholder: (_, _) => ColoredBox(color: colors.paper),
                errorWidget: (_, _, _) => _ComposedPage(document: document, width: pageWidth),
              ),
            if (thumbnail?.kind == ThumbnailKind.video) const _PlayBadge(),
            if (showBadges) _Badges(document: document, width: pageWidth),
          ],
        );
      },
    );

    page = DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(6),
        boxShadow: [
          BoxShadow(color: Colors.black.withValues(alpha: context.isDark ? .35 : .07), blurRadius: 14, offset: const Offset(0, 6)),
          BoxShadow(color: Colors.black.withValues(alpha: context.isDark ? .3 : .05), blurRadius: 2, offset: const Offset(0, 1)),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(6),
        child: DecoratedBox(
          position: DecorationPosition.foreground,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(6),
            border: Border.all(color: colors.paperLine.withValues(alpha: .9)),
          ),
          child: ColoredBox(color: colors.paper, child: page),
        ),
      ),
    );

    if (heroTag != null) page = Hero(tag: heroTag!, child: page);

    return SizedBox(width: width, child: AspectRatio(aspectRatio: aspectRatio, child: page));
  }
}

/// Page composée : une feuille imprimée, à la couleur de la matière.
class _ComposedPage extends StatelessWidget {
  const _ComposedPage({required this.document, required this.width});

  final LibraryDocument document;
  final double width;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    // La vignette garde la couleur de matière du thème clair : c'est une page imprimée.
    final tint = document.discipline.colorFor(Brightness.light);
    final unit = width / 100;
    final exam = document.exam;

    return Stack(
      fit: StackFit.expand,
      children: [
        // Liseré de matière, en tête de page.
        Positioned(top: 0, left: 0, right: 0, height: unit * 2.2, child: ColoredBox(color: tint)),
        Padding(
          padding: EdgeInsets.fromLTRB(unit * 9, unit * 11, unit * 9, unit * 8),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(document.discipline.icon, size: unit * 8, color: tint),
                  SizedBox(width: unit * 2.5),
                  Expanded(
                    child: Text(
                      (exam != null ? exam.label() : document.discipline.label).toUpperCase(),
                      maxLines: 1,
                      overflow: TextOverflow.clip,
                      style: TextStyle(
                        fontSize: unit * 5.4,
                        fontWeight: FontWeight.w700,
                        letterSpacing: unit * .35,
                        color: tint,
                      ),
                    ),
                  ),
                ],
              ),
              SizedBox(height: unit * 6),
              Text(
                document.title,
                maxLines: 4,
                overflow: TextOverflow.ellipsis,
                style: AppTheme.serif(
                  fontSize: unit * 9.6,
                  fontWeight: FontWeight.w600,
                  height: 1.18,
                  color: colors.paperForeground,
                ),
              ),
              SizedBox(height: unit * 7),
              Expanded(child: _TextLines(unit: unit, color: colors.paperLine)),
              Row(
                children: [
                  Container(width: unit * 10, height: unit * .9, color: tint.withValues(alpha: .55)),
                  const Spacer(),
                  Text(
                    document.kind.label.toUpperCase(),
                    style: TextStyle(
                      fontSize: unit * 4.6,
                      fontWeight: FontWeight.w700,
                      letterSpacing: unit * .3,
                      color: colors.paperForeground.withValues(alpha: .45),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Lignes de texte suggérées : autant que la place en permet.
class _TextLines extends StatelessWidget {
  const _TextLines({required this.unit, required this.color});

  final double unit;
  final Color color;

  static const _widths = [1.0, .94, .98, .7, 1.0, .88, .96, .55, 1.0, .9, .8];

  @override
  Widget build(BuildContext context) => LayoutBuilder(
        builder: (context, constraints) {
          final step = unit * 6.2;
          final count = (constraints.maxHeight / step).floor().clamp(0, _widths.length);
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (var index = 0; index < count; index++)
                Padding(
                  padding: EdgeInsets.only(bottom: step - unit * 2),
                  child: FractionallySizedBox(
                    widthFactor: _widths[index],
                    child: Container(
                      height: unit * 2,
                      decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(unit)),
                    ),
                  ),
                ),
            ],
          );
        },
      );
}

class _PlayBadge extends StatelessWidget {
  const _PlayBadge();

  @override
  Widget build(BuildContext context) => Center(
        child: Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(color: Colors.black.withValues(alpha: .55), shape: BoxShape.circle),
          child: const Icon(Icons.play_arrow_rounded, color: Colors.white, size: 24),
        ),
      );
}

/// Badges discrets : document privé, correction disponible.
class _Badges extends StatelessWidget {
  const _Badges({required this.document, required this.width});

  final LibraryDocument document;
  final double width;

  @override
  Widget build(BuildContext context) {
    final showCorrection = document.hasCorrection && document.supportsCorrection;
    if (document.visibility == DocumentVisibility.public && !showCorrection) return const SizedBox.shrink();
    final small = width < 90;
    return Positioned(
      left: 6,
      right: 6,
      bottom: 6,
      child: Row(
        children: [
          if (showCorrection)
            // La pastille se réduit plutôt que de déborder d'une vignette étroite.
            Flexible(
              child: FittedBox(
                fit: BoxFit.scaleDown,
                alignment: Alignment.centerLeft,
                child: _Pill(
                  icon: Icons.check_rounded,
                  label: small ? null : (document.isExam ? t('Corrigé') : t('Correction')),
                  color: context.colors.success,
                ),
              ),
            ),
          const Spacer(),
          if (document.isPrivate) _Pill(icon: Icons.lock_rounded, color: context.colors.ink),
        ],
      ),
    );
  }
}

class _Pill extends StatelessWidget {
  const _Pill({required this.icon, required this.color, this.label});

  final IconData icon;
  final Color color;
  final String? label;

  @override
  Widget build(BuildContext context) => Container(
        padding: EdgeInsets.symmetric(horizontal: label == null ? 4 : 6, vertical: 3),
        decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(999)),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 11, color: Colors.white),
            if (label != null) ...[
              const SizedBox(width: 3),
              Text(label!, style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700)),
            ],
          ],
        ),
      );
}
