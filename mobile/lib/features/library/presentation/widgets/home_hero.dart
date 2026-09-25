import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/greeting.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';

/// Haut de l'accueil, comme celui du site : une page de cahier (lignes et
/// marge), le mot du moment, un bureau où trois vraies pages du fonds flottent
/// en éventail, la recherche, puis les chiffres du fonds qui défilent.
class HomeHero extends StatelessWidget {
  const HomeHero({super.key, required this.firstName, required this.documents, this.now});

  final String? firstName;

  /// `null` pendant le chargement.
  final List<LibraryDocument>? documents;

  /// Heure du mot d'accueil ; l'heure courante par défaut.
  final DateTime? now;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final time = now ?? DateTime.now();
    final greeting = greetingFor(time, firstName: firstName);
    final documents = this.documents;

    return Stack(
      children: [
        // Page de cahier, qui s'efface vers le bas.
        Positioned.fill(
          child: ShaderMask(
            blendMode: BlendMode.dstIn,
            shaderCallback: (bounds) => const LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [Colors.black, Colors.transparent],
              stops: [.35, 1],
            ).createShader(bounds),
            child: CustomPaint(
              painter: _RuledPaper(line: colors.paperLine.withValues(alpha: context.isDark ? .25 : .8), margin: colors.primary),
            ),
          ),
        ),
        // Halo bordeaux, très léger, derrière le bureau.
        Positioned(
          right: -120,
          top: 40,
          child: IgnorePointer(
            child: Container(
              width: 320,
              height: 320,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [colors.primary.withValues(alpha: context.isDark ? .16 : .09), colors.primary.withValues(alpha: 0)],
                ),
              ),
            ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              FadeSlideIn(child: _GreetingChip(salutation: greeting.salutation, moment: dayMomentOf(time))),
              const SizedBox(height: 14),
              FadeSlideIn(
                index: 1,
                child: Text(greeting.message, style: context.text.headlineMedium?.copyWith(height: 1.12)),
              ),
              const SizedBox(height: 18),
              FadeSlideIn(index: 2, child: _Desk(documents: documents)),
              const SizedBox(height: 18),
              FadeSlideIn(index: 3, child: const _SearchBar()),
              const SizedBox(height: 18),
              AnimatedSwitcher(
                duration: Motion.slow,
                child: documents == null
                    ? const SizedBox(height: 52)
                    : _Figures(key: const ValueKey('chiffres'), documents: documents),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

/// Lignes de cahier et marge rouge.
class _RuledPaper extends CustomPainter {
  const _RuledPaper({required this.line, required this.margin});

  final Color line;
  final Color margin;

  static const _step = 30.0;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = line
      ..strokeWidth = 1;
    for (var y = _step; y < size.height; y += _step) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
    canvas.drawLine(
      const Offset(10, 0),
      Offset(10, size.height),
      Paint()
        ..color = margin.withValues(alpha: .18)
        ..strokeWidth = 1.2,
    );
  }

  @override
  bool shouldRepaint(_RuledPaper oldDelegate) => oldDelegate.line != line || oldDelegate.margin != margin;
}

class _GreetingChip extends StatelessWidget {
  const _GreetingChip({required this.salutation, required this.moment});

  final String salutation;
  final DayMoment moment;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final icon = switch (moment) {
      DayMoment.morning => Icons.wb_twilight_rounded,
      DayMoment.noon || DayMoment.afternoon => Icons.wb_sunny_rounded,
      DayMoment.evening => Icons.nights_stay_outlined,
      DayMoment.night => Icons.bedtime_rounded,
    };
    return Container(
      padding: const EdgeInsets.fromLTRB(4, 4, 14, 4),
      decoration: BoxDecoration(
        color: colors.card.withValues(alpha: .9),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: colors.border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(color: colors.primary, shape: BoxShape.circle),
            child: Icon(icon, size: 16, color: Theme.of(context).colorScheme.onPrimary),
          ),
          const SizedBox(width: 8),
          Flexible(
            child: Text(
              salutation,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.labelLarge?.copyWith(fontWeight: FontWeight.w700),
            ),
          ),
        ],
      ),
    );
  }
}

/// Le bureau : trois pages réelles posées en éventail, qui flottent chacune
/// à son rythme, très lentement. Celle du milieu a sa fiche en surimpression.
class _Desk extends StatefulWidget {
  const _Desk({required this.documents});

  final List<LibraryDocument>? documents;

  @override
  State<_Desk> createState() => _DeskState();
}

class _DeskState extends State<_Desk> with SingleTickerProviderStateMixin {
  late final AnimationController _float;

  /// Place, largeur (en part du bureau), inclinaison et décalage de phase.
  static const _slots = [
    (left: .04, top: 30.0, width: .29, angle: -.14, phase: 0.0, z: 0),
    (left: .64, top: 24.0, width: .29, angle: .12, phase: .66, z: 1),
    (left: .33, top: 8.0, width: .33, angle: -.025, phase: .33, z: 2),
  ];

  @override
  void initState() {
    super.initState();
    _float = AnimationController(vsync: this, duration: const Duration(seconds: 9))..repeat();
  }

  @override
  void dispose() {
    _float.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final documents = widget.documents;
    // Au plus trois pages, rangées pour que la plus récente passe au milieu, devant.
    final pages = documents?.take(3).toList() ?? const <LibraryDocument>[];
    final ordered = switch (pages.length) {
      3 => [pages[1], pages[2], pages[0]],
      2 => [pages[1], pages[0]],
      _ => pages,
    };
    final slots = switch (ordered.length) {
      1 => [_slots[2]],
      2 => [_slots[0], _slots[2]],
      _ => _slots,
    };
    final featured = pages.firstOrNull;

    return LayoutBuilder(
      builder: (context, constraints) {
        final width = constraints.maxWidth;
        final middlePageHeight = width * .33 / DocumentThumb.aspectRatio;
        final height = math.min(middlePageHeight + 36, 230.0);

        Widget page(int index, Widget child) {
          final slot = slots[index];
          return AnimatedBuilder(
            animation: _float,
            builder: (context, child) {
              final lift = math.sin((_float.value + slot.phase) * math.pi * 2) * 5;
              return Positioned(
                left: width * slot.left,
                top: slot.top + lift,
                width: width * slot.width,
                child: Transform.rotate(angle: slot.angle, child: child),
              );
            },
            child: child,
          );
        }

        return SizedBox(
          height: height,
          child: Stack(
            clipBehavior: Clip.none,
            children: [
              // Plan de travail pointillé, sous les pages.
              Positioned(
                left: 0,
                right: 0,
                top: height * .28,
                bottom: 0,
                child: Container(
                  decoration: BoxDecoration(
                    color: colors.surface,
                    borderRadius: BorderRadius.circular(26),
                    border: Border.all(color: colors.border),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(26),
                    child: CustomPaint(painter: _Dots(color: colors.border)),
                  ),
                ),
              ),
              if (documents == null)
                for (final (index, _) in _slots.indexed)
                  page(
                    index,
                    SkeletonScope(
                      child: AspectRatio(
                        aspectRatio: DocumentThumb.aspectRatio,
                        child: Skeleton(radius: 6, height: double.infinity),
                      ),
                    ),
                  )
              else
                for (final (index, document) in ordered.indexed)
                  page(
                    index,
                    Pressable(
                      onTap: () => context.push(Routes.document(document)),
                      scale: .94,
                      child: DocumentThumb(document: document, showBadges: false),
                    ),
                  ),
              if (featured != null)
                Positioned(
                  left: width * .1,
                  right: width * .1,
                  bottom: 10,
                  child: _FeaturedTag(document: featured),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _Dots extends CustomPainter {
  const _Dots({required this.color});

  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()..color = color;
    for (var x = 9.0; x < size.width; x += 18) {
      for (var y = 9.0; y < size.height; y += 18) {
        canvas.drawCircle(Offset(x, y), .9, paint);
      }
    }
  }

  @override
  bool shouldRepaint(_Dots oldDelegate) => oldDelegate.color != color;
}

/// Fiche du document le plus récent, posée sur le bureau.
class _FeaturedTag extends StatelessWidget {
  const _FeaturedTag({required this.document});

  final LibraryDocument document;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final tint = document.discipline.colorFor(Theme.of(context).brightness);
    return Pressable(
      onTap: () => context.push(Routes.document(document)),
      scale: .96,
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        padding: const EdgeInsets.fromLTRB(6, 6, 6, 6),
        decoration: BoxDecoration(
          color: colors.card.withValues(alpha: .96),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: pressed ? colors.primary.withValues(alpha: .5) : colors.border),
          boxShadow: [
            BoxShadow(color: Colors.black.withValues(alpha: context.isDark ? .4 : .12), blurRadius: 24, offset: const Offset(0, 10)),
          ],
        ),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(color: tint, borderRadius: BorderRadius.circular(11)),
              child: Icon(document.discipline.icon, size: 19, color: Colors.white),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'NOUVEAU · ${document.discipline.label.toUpperCase()}',
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.labelSmall?.copyWith(color: colors.mutedForeground),
                  ),
                  Text(document.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleSmall),
                ],
              ),
            ),
            const SizedBox(width: 6),
            AnimatedSlide(
              duration: Motion.quick,
              curve: Motion.curve,
              offset: Offset(pressed ? .2 : 0, 0),
              child: Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(color: colors.primarySoft, shape: BoxShape.circle),
                child: Icon(Icons.arrow_forward_rounded, size: 18, color: colors.primaryStrong),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// La barre de recherche de l'accueil : elle ouvre l'onglet Rechercher.
class _SearchBar extends StatelessWidget {
  const _SearchBar();

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Pressable(
      onTap: () => context.go(Routes.search),
      scale: .97,
      semanticLabel: 'Rechercher un document',
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        padding: const EdgeInsets.fromLTRB(20, 6, 6, 6),
        decoration: BoxDecoration(
          color: colors.card,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: pressed ? colors.primary : colors.border, width: pressed ? 1.6 : 1.2),
          boxShadow: [
            BoxShadow(
              color: (pressed ? colors.primary : Colors.black).withValues(alpha: pressed ? .12 : (context.isDark ? .3 : .06)),
              blurRadius: pressed ? 0 : 18,
              spreadRadius: pressed ? 5 : 0,
              offset: Offset(0, pressed ? 0 : 8),
            ),
          ],
        ),
        child: Row(
          children: [
            Icon(Icons.search_rounded, color: pressed ? colors.primary : colors.mutedForeground),
            const SizedBox(width: 12),
            Expanded(
              // Une seule ligne, quelle que soit la taille de texte du téléphone.
              child: Text(
                'Un cours, un sujet, un auteur…',
                maxLines: 1,
                softWrap: false,
                overflow: TextOverflow.ellipsis,
                style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground),
              ),
            ),
            AnimatedSlide(
              duration: Motion.quick,
              curve: Motion.curve,
              offset: Offset(pressed ? .12 : 0, 0),
              child: Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                  color: colors.primary,
                  shape: BoxShape.circle,
                  boxShadow: [BoxShadow(color: colors.primary.withValues(alpha: .35), blurRadius: 12, offset: const Offset(0, 5))],
                ),
                child: Icon(Icons.arrow_forward_rounded, size: 20, color: Theme.of(context).colorScheme.onPrimary),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Les chiffres du fonds, qui défilent jusqu'à leur valeur.
class _Figures extends StatelessWidget {
  const _Figures({super.key, required this.documents});

  final List<LibraryDocument> documents;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final exams = documents.where((document) => document.isExam).length;
    final disciplines = documents.map((document) => document.discipline).where((d) => d != Discipline.autre).toSet().length;
    final figures = [
      (documents.length, documents.length == 1 ? 'document' : 'documents'),
      (exams, exams == 1 ? 'sujet' : 'sujets'),
      (disciplines, disciplines == 1 ? 'matière' : 'matières'),
    ];

    return IntrinsicHeight(
      child: Row(
        children: [
          for (final (index, (value, label)) in figures.indexed) ...[
            if (index > 0) VerticalDivider(width: 28, color: colors.border),
            Flexible(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: value.toDouble()),
                    duration: const Duration(milliseconds: 1100),
                    curve: Curves.easeOutCubic,
                    builder: (context, animated, _) => Text(
                      formatCount(animated.round()),
                      style: context.text.headlineSmall?.copyWith(fontWeight: FontWeight.w700, height: 1.1),
                    ),
                  ),
                  Text(
                    label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
