import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Attente aux couleurs de SynerZam : le monogramme qui respire, trois pages
/// qui se soulèvent tour à tour, et quelques mots qui changent. Même dessin
/// que l'écran d'ouverture du site.
class BrandLoader extends StatefulWidget {
  const BrandLoader({super.key, this.captions = defaultCaptions});

  // Traduites à l'affichage : une constante ne peut pas appeler `t()`.
  static const defaultCaptions = ['Ouverture…', 'On range les fiches…', 'Presque prêt…'];

  /// Le dernier mot reste affiché si l'attente se prolonge.
  final List<String> captions;

  @override
  State<BrandLoader> createState() => _BrandLoaderState();
}

class _BrandLoaderState extends State<BrandLoader> with SingleTickerProviderStateMixin {
  late final AnimationController _motion =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 1500))..repeat();
  Timer? _timer;
  int _caption = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(milliseconds: 1400), (timer) {
      if (_caption >= widget.captions.length - 1) {
        timer.cancel();
      } else {
        setState(() => _caption++);
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _motion.dispose();
    super.dispose();
  }

  /// Soulèvement d'une page : monte vite, redescend doucement.
  double _lift(double t) => t < .4 ? Curves.easeOut.transform(t / .4) : Curves.easeInOut.transform((1 - t) / .6);

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final still = MediaQuery.of(context).disableAnimations;

    return Center(
      child: Semantics(
        label: t('Chargement'),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedBuilder(
              animation: _motion,
              builder: (context, child) {
                final wave = still ? 0.0 : math.sin(_motion.value * 2 * math.pi);
                return Transform.scale(
                  scale: 1 + .05 * wave,
                  child: DecoratedBox(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(
                          color: colors.primary.withValues(alpha: .12 + .08 * wave),
                          blurRadius: 30,
                          spreadRadius: 8,
                        ),
                      ],
                    ),
                    child: child,
                  ),
                );
              },
              child: Image.asset(
                context.isDark ? 'assets/images/logo_dark.png' : 'assets/images/logo.png',
                width: 64,
                height: 64,
              ),
            ),
            const SizedBox(height: 20),
            SizedBox(
              height: 42,
              child: Row(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  for (var page = 0; page < 3; page++) ...[
                    if (page > 0) const SizedBox(width: 9),
                    AnimatedBuilder(
                      animation: _motion,
                      builder: (context, child) {
                        final lift = still ? 1.0 : _lift((_motion.value - page * .12) % 1);
                        return Transform.translate(
                          offset: Offset(0, -9 * lift),
                          child: Opacity(opacity: .55 + .45 * lift, child: child),
                        );
                      },
                      child: const _Page(),
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 14),
            AnimatedSwitcher(
              duration: Motion.quick,
              child: Text(
                t(widget.captions[_caption]),
                key: ValueKey(_caption),
                style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Une petite page : une ligne de titre bordeaux, trois lignes de texte.
class _Page extends StatelessWidget {
  const _Page();

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    Widget line(double width, Color color) => Container(
          width: width,
          height: 2,
          margin: const EdgeInsets.only(bottom: 3),
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(2)),
        );
    return Container(
      width: 26,
      height: 34,
      padding: const EdgeInsets.fromLTRB(5, 6, 5, 0),
      decoration: BoxDecoration(
        color: colors.paper,
        borderRadius: BorderRadius.circular(3),
        border: Border.all(color: colors.paperLine),
        boxShadow: [BoxShadow(color: Colors.black.withValues(alpha: .08), blurRadius: 2, offset: const Offset(0, 1))],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          line(10, colors.primary),
          line(16, colors.paperLine),
          line(16, colors.paperLine),
          line(12, colors.paperLine),
        ],
      ),
    );
  }
}
