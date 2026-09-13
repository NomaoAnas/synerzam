import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';

/// Emplacement en cours de chargement : une pulsation lente, sans scintillement.
///
/// Toutes les formes d'un même [SkeletonScope] respirent ensemble.
class SkeletonScope extends StatefulWidget {
  const SkeletonScope({super.key, required this.child});

  final Widget child;

  @override
  State<SkeletonScope> createState() => _SkeletonScopeState();
}

class _SkeletonScopeState extends State<SkeletonScope> with SingleTickerProviderStateMixin {
  late final _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500))
    ..repeat(reverse: true);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => _SkeletonPulse(
        animation: CurvedAnimation(parent: _controller, curve: Curves.easeInOutSine),
        child: widget.child,
      );
}

class _SkeletonPulse extends InheritedWidget {
  const _SkeletonPulse({required this.animation, required super.child});

  final Animation<double> animation;

  @override
  bool updateShouldNotify(_SkeletonPulse oldWidget) => animation != oldWidget.animation;
}

class Skeleton extends StatelessWidget {
  const Skeleton({super.key, this.width, this.height = 14, this.radius = Radii.sm});

  /// Ligne de texte.
  const Skeleton.line({super.key, this.width, this.height = 12}) : radius = 999;

  final double? width;
  final double height;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final pulse = context.dependOnInheritedWidgetOfExactType<_SkeletonPulse>()?.animation;
    Widget box(Color color) => Container(
          width: width,
          height: height,
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(radius)),
        );
    if (pulse == null) return box(colors.muted);
    return AnimatedBuilder(
      animation: pulse,
      builder: (context, _) => box(Color.lerp(colors.muted, colors.surface, pulse.value)!),
    );
  }
}
