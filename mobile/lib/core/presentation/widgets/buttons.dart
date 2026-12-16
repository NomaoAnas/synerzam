import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/* ------------------------------------------------------------------
   Pression : tout ce qui se touche s'enfonce un peu, puis rebondit.
   ------------------------------------------------------------------ */

/// Rend [child] (ou ce que construit [builder]) sensible au toucher : il
/// s'enfonce sous le doigt, puis revient avec un léger rebond. Un petit
/// retour haptique confirme le geste.
///
/// Sans [onTap] ni [onLongPress], rien ne bouge : l'élément est inactif.
class Pressable extends StatefulWidget {
  const Pressable({
    super.key,
    this.child,
    this.builder,
    this.onTap,
    this.onLongPress,
    this.scale = .95,
    this.haptic = true,
    this.semanticLabel,
    this.button = true,
    this.mergeSemantics = true,
  }) : assert(child != null || builder != null);

  final Widget? child;

  /// Pour les éléments qui changent d'allure quand on appuie (ombre, couleur).
  final Widget Function(BuildContext context, bool pressed)? builder;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final double scale;
  final bool haptic;
  /// Remplace, pour les lecteurs d'écran, les textes de l'élément.
  final String? semanticLabel;
  final bool button;

  /// Sans libellé, les textes de l'élément sont annoncés d'un bloc. À
  /// désactiver quand il contient d'autres boutons (un menu), qui doivent
  /// rester accessibles séparément.
  final bool mergeSemantics;

  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;
  bool _pressed = false;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 90),
      reverseDuration: const Duration(milliseconds: 420),
    );
  }

  bool get _enabled => widget.onTap != null || widget.onLongPress != null;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _down() {
    if (!_enabled) return;
    setState(() => _pressed = true);
    _controller.forward();
  }

  Future<void> _up() async {
    if (!mounted) return;
    setState(() => _pressed = false);
    // Un toucher très bref doit quand même se voir : on finit l'enfoncement.
    if (_controller.value < 1) await _controller.forward();
    if (mounted) await _controller.animateBack(0, curve: Curves.easeOutBack);
  }

  void _tap() {
    if (widget.haptic) HapticFeedback.selectionClick();
    widget.onTap?.call();
  }

  @override
  Widget build(BuildContext context) {
    final content = widget.builder?.call(context, _pressed) ?? widget.child!;
    // Un libellé donné remplace les textes de l'élément ; sinon ses textes
    // sont réunis en une seule annonce. Jamais les deux : le lecteur d'écran
    // lirait le libellé deux fois.
    final semantics = Semantics(
      button: widget.button,
      enabled: _enabled,
      label: widget.semanticLabel,
      excludeSemantics: widget.semanticLabel != null,
      // Les actions du détecteur de gestes sont exclues avec ses textes : on
      // les redonne ici, sans quoi un lecteur d'écran ne pourrait pas activer.
      onTap: widget.onTap == null ? null : _tap,
      onLongPress: widget.onLongPress,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: _enabled ? (_) => _down() : null,
        onTapUp: _enabled ? (_) => _up() : null,
        onTapCancel: _enabled ? _up : null,
        onTap: widget.onTap == null ? null : _tap,
        onLongPress: widget.onLongPress,
        child: AnimatedBuilder(
          animation: _controller,
          builder: (context, child) => Transform.scale(
            scale: 1 - (1 - widget.scale) * _controller.value,
            child: child,
          ),
          child: content,
        ),
      ),
    );
    if (widget.semanticLabel != null || !widget.mergeSemantics) return semantics;
    return MergeSemantics(child: semantics);
  }
}

/* ------------------------------------------------------------------
   Boutons
   ------------------------------------------------------------------ */

enum AppButtonVariant {
  /// L'action principale d'un écran : bordeaux, en relief.
  primary,

  /// Action secondaire : carte claire, bord fin.
  secondary,

  /// Lien d'action : du texte, une pastille qui apparaît sous le doigt.
  ghost,

  /// Suppression et actions sans retour.
  danger,

  /// Sur un encart sombre.
  inverse,
}

enum AppButtonSize {
  large(54, 16, 22),
  medium(46, 15, 18),
  small(38, 13.5, 14);

  const AppButtonSize(this.height, this.fontSize, this.padding);

  final double height;
  final double fontSize;
  final double padding;
}

/// Bouton de SynerZam : une gélule qui s'enfonce et rebondit, son ombre qui se
/// resserre sous le doigt, et une flèche logée dans une pastille qui avance
/// quand on appuie. Pendant une attente, le libellé laisse place à trois
/// points qui ondulent, sans que le bouton change de taille.
class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    this.onPressed,
    this.icon,
    this.leading,
    this.trailingIcon,
    this.variant = AppButtonVariant.primary,
    this.size = AppButtonSize.large,
    this.loading = false,
    this.expand = false,
  });

  const AppButton.secondary({
    super.key,
    required this.label,
    this.onPressed,
    this.icon,
    this.leading,
    this.trailingIcon,
    this.size = AppButtonSize.large,
    this.loading = false,
    this.expand = false,
  }) : variant = AppButtonVariant.secondary;

  const AppButton.ghost({
    super.key,
    required this.label,
    this.onPressed,
    this.icon,
    this.trailingIcon,
    this.size = AppButtonSize.medium,
    this.loading = false,
    this.expand = false,
  })  : variant = AppButtonVariant.ghost,
        leading = null;

  const AppButton.danger({
    super.key,
    required this.label,
    this.onPressed,
    this.icon,
    this.trailingIcon,
    this.size = AppButtonSize.large,
    this.loading = false,
    this.expand = false,
  })  : variant = AppButtonVariant.danger,
        leading = null;

  final String label;
  final VoidCallback? onPressed;
  final IconData? icon;

  /// Remplace [icon] : un logo, une image.
  final Widget? leading;

  /// Icône finale, dans sa pastille : une flèche pour « continuer ».
  final IconData? trailingIcon;
  final AppButtonVariant variant;
  final AppButtonSize size;
  final bool loading;

  /// Occupe toute la largeur disponible.
  final bool expand;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final enabled = onPressed != null && !loading;
    final style = _ButtonStyle.of(variant, colors, Theme.of(context).colorScheme.onPrimary);

    return AnimatedOpacity(
      duration: Motion.quick,
      opacity: onPressed == null && !loading ? .45 : 1,
      child: Pressable(
        onTap: enabled ? onPressed : null,
        scale: variant == AppButtonVariant.ghost ? .94 : .96,
        semanticLabel: label,
        builder: (context, pressed) {
          final content = Row(
            mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (leading != null || icon != null) ...[
                leading ?? Icon(icon, size: size.fontSize + 4, color: style.foreground),
                SizedBox(width: size == AppButtonSize.small ? 6 : 9),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: context.text.labelLarge?.copyWith(
                    fontSize: size.fontSize,
                    fontWeight: FontWeight.w700,
                    letterSpacing: .1,
                    color: style.foreground,
                  ),
                ),
              ),
              if (trailingIcon != null) ...[
                SizedBox(width: size == AppButtonSize.small ? 6 : 10),
                AnimatedSlide(
                  duration: Motion.quick,
                  curve: Motion.curve,
                  offset: Offset(pressed ? .18 : 0, 0),
                  child: Container(
                    width: size.height - 20,
                    height: size.height - 20,
                    decoration: BoxDecoration(color: style.bubble, shape: BoxShape.circle),
                    child: Icon(trailingIcon, size: size.fontSize + 2, color: style.foreground),
                  ),
                ),
              ],
            ],
          );

          return AnimatedContainer(
            duration: Motion.quick,
            curve: Motion.curve,
            height: size.height,
            padding: EdgeInsets.only(
              left: size.padding,
              right: trailingIcon != null ? 7 : size.padding,
            ),
            decoration: BoxDecoration(
              gradient: style.gradient(pressed),
              color: style.gradient(pressed) == null ? style.background(pressed) : null,
              borderRadius: BorderRadius.circular(size.height),
              border: style.border(pressed),
              boxShadow: style.shadow(pressed, enabled),
            ),
            child: AnimatedSwitcher(
              duration: Motion.quick,
              transitionBuilder: (child, animation) => FadeTransition(
                opacity: animation,
                child: ScaleTransition(scale: Tween(begin: .85, end: 1.0).animate(animation), child: child),
              ),
              child: loading
                  ? Center(key: const ValueKey('attente'), child: WaveDots(color: style.foreground))
                  : KeyedSubtree(key: const ValueKey('libellé'), child: content),
            ),
          );
        },
      ),
    );
  }
}

/// Couleurs d'une variante de bouton, au repos et enfoncé.
class _ButtonStyle {
  const _ButtonStyle({
    required this.foreground,
    required this.bubble,
    required this.base,
    this.pressedBase,
    this.top,
    this.borderColor,
    this.pressedBorderColor,
    this.glow,
  });

  final Color foreground;
  final Color bubble;
  final Color base;
  final Color? pressedBase;

  /// Haut du dégradé : un reflet discret, comme une reliure.
  final Color? top;
  final Color? borderColor;
  final Color? pressedBorderColor;

  /// Ombre teintée, sous les boutons pleins.
  final Color? glow;

  static _ButtonStyle of(AppButtonVariant variant, AppColors colors, Color onPrimary) => switch (variant) {
        AppButtonVariant.primary => _ButtonStyle(
            foreground: onPrimary,
            bubble: Colors.white.withValues(alpha: .18),
            base: colors.primary,
            pressedBase: Color.lerp(colors.primary, Colors.black, .12),
            top: Color.lerp(colors.primary, Colors.white, .16),
            glow: colors.primary,
          ),
        AppButtonVariant.danger => _ButtonStyle(
            foreground: Colors.white,
            bubble: Colors.white.withValues(alpha: .18),
            base: colors.destructive,
            pressedBase: Color.lerp(colors.destructive, Colors.black, .12),
            top: Color.lerp(colors.destructive, Colors.white, .14),
            glow: colors.destructive,
          ),
        AppButtonVariant.inverse => _ButtonStyle(
            foreground: colors.ink,
            bubble: colors.ink.withValues(alpha: .08),
            base: colors.inkForeground,
            pressedBase: Color.lerp(colors.inkForeground, colors.ink, .08),
          ),
        AppButtonVariant.secondary => _ButtonStyle(
            foreground: colors.foreground,
            bubble: colors.surface,
            base: colors.card,
            pressedBase: colors.primarySoft,
            borderColor: colors.input,
            pressedBorderColor: colors.primary,
          ),
        AppButtonVariant.ghost => _ButtonStyle(
            foreground: colors.primaryStrong,
            bubble: colors.primarySoft,
            base: colors.primarySoft.withValues(alpha: 0),
            pressedBase: colors.primarySoft,
          ),
      };

  Color background(bool pressed) => pressed ? (pressedBase ?? base) : base;

  Gradient? gradient(bool pressed) {
    if (top == null) return null;
    final bottom = background(pressed);
    return LinearGradient(
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
      colors: [pressed ? bottom : top!, bottom],
    );
  }

  BoxBorder? border(bool pressed) {
    if (borderColor == null) return null;
    return Border.all(color: pressed ? (pressedBorderColor ?? borderColor!) : borderColor!, width: 1.2);
  }

  List<BoxShadow>? shadow(bool pressed, bool enabled) {
    if (glow == null || !enabled) return null;
    return [
      BoxShadow(
        color: glow!.withValues(alpha: pressed ? .18 : .32),
        blurRadius: pressed ? 6 : 18,
        spreadRadius: pressed ? -2 : -4,
        offset: Offset(0, pressed ? 2 : 8),
      ),
    ];
  }
}

/// Trois points qui ondulent : l'attente, sans roue qui tourne.
class WaveDots extends StatefulWidget {
  const WaveDots({super.key, this.color, this.size = 7});

  final Color? color;
  final double size;

  @override
  State<WaveDots> createState() => _WaveDotsState();
}

class _WaveDotsState extends State<WaveDots> with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100))..repeat();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.color ?? context.colors.primary;
    return Semantics(
      label: t('Chargement'),
      child: AnimatedBuilder(
        animation: _controller,
        builder: (context, _) => Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (var index = 0; index < 3; index++)
              Builder(builder: (context) {
                final phase = (_controller.value - index * .16) % 1;
                final lift = math.sin(phase * math.pi * 2).clamp(0, 1).toDouble();
                return Container(
                  margin: EdgeInsets.symmetric(horizontal: widget.size * .35),
                  width: widget.size,
                  height: widget.size,
                  transform: Matrix4.translationValues(0, -lift * widget.size * .8, 0),
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: .45 + lift * .55),
                    shape: BoxShape.circle,
                  ),
                );
              }),
          ],
        ),
      ),
    );
  }
}

/// Bouton rond à icône : un disque discret qui se remplit sous le doigt.
class AppIconButton extends StatelessWidget {
  const AppIconButton({
    super.key,
    required this.icon,
    required this.tooltip,
    this.onPressed,
    this.filled = false,
    this.size = 44,
    this.color,
    this.child,
  });

  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;

  /// Fond plein au repos, pour se détacher d'une image ou d'un fond coloré.
  final bool filled;
  final double size;
  final Color? color;

  /// Remplace l'icône (avatar, compteur…).
  final Widget? child;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Tooltip(
      message: tooltip,
      child: Pressable(
        onTap: onPressed,
        scale: .88,
        semanticLabel: tooltip,
        builder: (context, pressed) => AnimatedContainer(
          duration: Motion.quick,
          curve: Motion.curve,
          width: size,
          height: size,
          decoration: BoxDecoration(
            color: pressed ? colors.muted : (filled ? colors.surface : colors.surface.withValues(alpha: 0)),
            shape: BoxShape.circle,
            border: filled ? Border.all(color: colors.border) : null,
          ),
          alignment: Alignment.center,
          child: child ??
              Icon(
                icon,
                size: size * .5,
                color: onPressed == null ? colors.mutedForeground : (color ?? colors.foreground),
              ),
        ),
      ),
    );
  }
}

/* ------------------------------------------------------------------
   Choix : une pastille qui glisse d'une option à l'autre.
   ------------------------------------------------------------------ */

class ChoiceOption<T> {
  const ChoiceOption({required this.value, required this.label, this.icon, this.count});

  final T value;
  final String label;
  final IconData? icon;

  /// Nombre affiché à côté du libellé, dans une petite bulle.
  final int? count;
}

/// Rangée d'options à choix unique. La pastille de sélection ne saute pas :
/// elle glisse jusqu'à l'option touchée en s'étirant, puis se pose. La rangée
/// défile d'elle-même pour garder l'option choisie en vue.
class SlidingChoices<T> extends StatefulWidget {
  const SlidingChoices({
    super.key,
    required this.options,
    required this.selected,
    required this.onChanged,
    this.padding = const EdgeInsets.symmetric(horizontal: 20),
    this.expand = false,
  });

  final List<ChoiceOption<T>> options;
  final T selected;
  final ValueChanged<T> onChanged;
  final EdgeInsetsGeometry padding;

  /// Les options se partagent toute la largeur, sans défilement.
  final bool expand;

  @override
  State<SlidingChoices<T>> createState() => _SlidingChoicesState<T>();
}

class _SlidingChoicesState<T> extends State<SlidingChoices<T>> {
  final _stackKey = GlobalKey();
  List<GlobalKey> _keys = [];
  Rect? _indicator;

  @override
  void initState() {
    super.initState();
    _syncKeys();
    WidgetsBinding.instance.addPostFrameCallback((_) => _measure(scroll: false));
  }

  @override
  void didUpdateWidget(SlidingChoices<T> oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.options.length != widget.options.length) _syncKeys();
    WidgetsBinding.instance.addPostFrameCallback((_) => _measure(scroll: oldWidget.selected != widget.selected));
  }

  void _syncKeys() => _keys = [for (final _ in widget.options) GlobalKey()];

  Widget _fit(Widget child) =>
      widget.expand ? Flexible(child: FittedBox(fit: BoxFit.scaleDown, child: child)) : child;

  int get _selectedIndex => widget.options.indexWhere((option) => option.value == widget.selected);

  void _measure({required bool scroll}) {
    if (!mounted) return;
    final index = _selectedIndex;
    final stackBox = _stackKey.currentContext?.findRenderObject() as RenderBox?;
    if (index < 0 || index >= _keys.length || stackBox == null) {
      if (_indicator != null) setState(() => _indicator = null);
      return;
    }
    final itemContext = _keys[index].currentContext;
    final itemBox = itemContext?.findRenderObject() as RenderBox?;
    if (itemBox == null || !itemBox.hasSize) return;
    final offset = itemBox.localToGlobal(Offset.zero, ancestor: stackBox);
    final rect = offset & itemBox.size;
    if (rect != _indicator) setState(() => _indicator = rect);
    if (scroll && itemContext != null && !widget.expand) {
      Scrollable.ensureVisible(itemContext, alignment: .5, duration: Motion.medium, curve: Motion.curve);
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final indicator = _indicator;

    Widget item(int index) {
      final option = widget.options[index];
      final selected = option.value == widget.selected;
      final foreground = selected ? colors.primaryStrong : colors.foreground;
      final child = Pressable(
        key: _keys[index],
        onTap: () => widget.onChanged(option.value),
        scale: .93,
        semanticLabel: option.label,
        child: Container(
          height: 38,
          padding: const EdgeInsets.symmetric(horizontal: 14),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(999),
            // Le contour reste en place ; la pastille, elle, voyage dessous.
            border: Border.all(color: selected ? Colors.transparent : colors.border),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (option.icon != null) ...[
                Icon(option.icon, size: 16, color: foreground),
                const SizedBox(width: 6),
              ],
              // En pleine largeur, chaque option a une part fixe : le libellé
              // se réduit au besoin plutôt que de déborder.
              _fit(
                AnimatedDefaultTextStyle(
                  duration: Motion.quick,
                  style: context.text.labelMedium!.copyWith(
                    color: foreground,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
                  ),
                  child: Text(option.label, maxLines: 1),
                ),
              ),
              if (option.count != null) ...[
                const SizedBox(width: 6),
                AnimatedContainer(
                  duration: Motion.quick,
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                  decoration: BoxDecoration(
                    color: selected ? colors.primary.withValues(alpha: .14) : colors.muted,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    '${option.count}',
                    style: context.text.labelSmall?.copyWith(color: foreground, letterSpacing: 0),
                  ),
                ),
              ],
            ],
          ),
        ),
      );
      return widget.expand ? Expanded(child: child) : child;
    }

    final row = Stack(
      key: _stackKey,
      children: [
        if (indicator != null)
          AnimatedPositioned(
            duration: Motion.medium,
            curve: Curves.easeOutBack,
            left: indicator.left,
            top: indicator.top,
            width: indicator.width,
            height: indicator.height,
            child: DecoratedBox(
              decoration: BoxDecoration(
                color: colors.primarySoft,
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: colors.primary.withValues(alpha: .35)),
              ),
            ),
          ),
        Row(
          mainAxisSize: widget.expand ? MainAxisSize.max : MainAxisSize.min,
          children: [
            for (var index = 0; index < widget.options.length; index++) ...[
              if (index > 0) const SizedBox(width: 8),
              item(index),
            ],
          ],
        ),
      ],
    );

    if (widget.expand) return Padding(padding: widget.padding, child: row);
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: widget.padding,
      clipBehavior: Clip.none,
      child: row,
    );
  }
}

/// Case à cocher en forme d'étiquette : plusieurs peuvent l'être. Cochée,
/// elle se teinte et une coche apparaît en poussant doucement le libellé.
class ToggleChip extends StatelessWidget {
  const ToggleChip({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
    this.icon,
    this.count,
    this.iconColor,
  });

  final String label;
  final bool selected;
  final VoidCallback? onTap;
  final IconData? icon;
  final int? count;
  final Color? iconColor;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final foreground = selected ? colors.primaryStrong : colors.foreground;
    return Pressable(
      onTap: onTap,
      scale: .93,
      semanticLabel: label,
      child: AnimatedContainer(
        duration: Motion.quick,
        curve: Motion.curve,
        height: 38,
        padding: const EdgeInsets.symmetric(horizontal: 13),
        decoration: BoxDecoration(
          color: selected ? colors.primarySoft : colors.card,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: selected ? colors.primary.withValues(alpha: .45) : colors.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedSize(
              duration: Motion.quick,
              curve: Motion.curve,
              child: selected
                  ? Padding(
                      padding: const EdgeInsets.only(right: 5),
                      child: TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: 1),
                        duration: Motion.medium,
                        curve: Curves.elasticOut,
                        builder: (context, value, child) => Transform.scale(scale: value, child: child),
                        child: Icon(Icons.check_rounded, size: 16, color: colors.primaryStrong),
                      ),
                    )
                  : const SizedBox.shrink(),
            ),
            if (icon != null && !selected) ...[
              Icon(icon, size: 16, color: iconColor ?? colors.mutedForeground),
              const SizedBox(width: 6),
            ],
            Text(
              label,
              maxLines: 1,
              style: context.text.labelMedium?.copyWith(
                color: foreground,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w600,
              ),
            ),
            if (count != null) ...[
              const SizedBox(width: 6),
              Text(
                '$count',
                style: context.text.labelSmall?.copyWith(
                  color: selected ? colors.primaryStrong : colors.mutedForeground,
                  letterSpacing: 0,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Bouton « j'aime » : le cœur éclate en un anneau qui s'efface, puis se pose.
class LikeButton extends StatefulWidget {
  const LikeButton({super.key, required this.liked, required this.onPressed, this.count});

  final bool liked;
  final VoidCallback onPressed;
  final int? count;

  @override
  State<LikeButton> createState() => _LikeButtonState();
}

class _LikeButtonState extends State<LikeButton> with SingleTickerProviderStateMixin {
  late final AnimationController _burst;

  @override
  void initState() {
    super.initState();
    _burst = AnimationController(vsync: this, duration: const Duration(milliseconds: 650));
  }

  @override
  void didUpdateWidget(LikeButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.liked && !oldWidget.liked) _burst.forward(from: 0);
  }

  @override
  void dispose() {
    _burst.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final heart = colors.destructive;
    return Tooltip(
      message: widget.liked ? t('Je n’aime plus') : t('J’aime'),
      child: Pressable(
        onTap: widget.onPressed,
        scale: .85,
        semanticLabel: widget.liked ? t('Je n’aime plus') : t('J’aime'),
        child: SizedBox(
          width: 50,
          height: 50,
          child: AnimatedBuilder(
            animation: _burst,
            builder: (context, _) {
              final t = _burst.value;
              final ring = Curves.easeOutCubic.transform(t);
              final pop = t == 0 ? 1.0 : 1 + math.sin(t * math.pi) * .35;
              return Stack(
                alignment: Alignment.center,
                children: [
                  if (t > 0 && t < 1)
                    Container(
                      width: 22 + ring * 26,
                      height: 22 + ring * 26,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(color: heart.withValues(alpha: (1 - t) * .7), width: 3 * (1 - t) + .5),
                      ),
                    ),
                  if (t > 0 && t < 1)
                    for (var index = 0; index < 6; index++)
                      Transform.translate(
                        offset: Offset.fromDirection(index * math.pi / 3 - math.pi / 2, 12 + ring * 14),
                        child: Container(
                          width: 5 * (1 - t) + 1,
                          height: 5 * (1 - t) + 1,
                          decoration: BoxDecoration(
                            color: (index.isEven ? heart : colors.primary).withValues(alpha: 1 - t),
                            shape: BoxShape.circle,
                          ),
                        ),
                      ),
                  Transform.scale(
                    scale: pop,
                    child: AnimatedSwitcher(
                      duration: Motion.quick,
                      transitionBuilder: (child, animation) => ScaleTransition(scale: animation, child: child),
                      child: Icon(
                        widget.liked ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                        key: ValueKey(widget.liked),
                        color: widget.liked ? heart : colors.foreground,
                        size: 26,
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

/// Option d'une liste à choix unique : une carte qui se teinte quand on la
/// choisit, et un rond qui se remplit d'une coche avec un petit rebond.
class SelectableRow extends StatelessWidget {
  const SelectableRow({
    super.key,
    required this.title,
    required this.selected,
    required this.onTap,
    this.detail,
    this.icon,
  });

  final String title;
  final String? detail;
  final IconData? icon;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Pressable(
        onTap: onTap,
        scale: .97,
        child: AnimatedContainer(
          duration: Motion.medium,
          curve: Motion.curve,
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: selected ? colors.primarySoft : colors.card,
            borderRadius: BorderRadius.circular(Radii.lg),
            border: Border.all(color: selected ? colors.primary.withValues(alpha: .55) : colors.border, width: selected ? 1.4 : 1),
          ),
          child: Row(
            children: [
              if (icon != null) ...[
                AnimatedContainer(
                  duration: Motion.medium,
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: selected ? colors.primary : colors.surface,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    icon,
                    size: 20,
                    color: selected ? Theme.of(context).colorScheme.onPrimary : colors.foreground,
                  ),
                ),
                const SizedBox(width: 14),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: context.text.titleSmall),
                    if (detail != null)
                      Text(detail!, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                  ],
                ),
              ),
              const SizedBox(width: 10),
              _RadioMark(selected: selected),
            ],
          ),
        ),
      ),
    );
  }
}

class _RadioMark extends StatelessWidget {
  const _RadioMark({required this.selected});

  final bool selected;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return AnimatedContainer(
      duration: Motion.quick,
      width: 24,
      height: 24,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: selected ? colors.primary : Colors.transparent,
        border: Border.all(color: selected ? colors.primary : colors.input, width: 2),
      ),
      child: selected
          ? TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: Motion.medium,
              curve: Curves.elasticOut,
              builder: (context, value, child) => Transform.scale(scale: value, child: child),
              child: Icon(Icons.check_rounded, size: 15, color: Theme.of(context).colorScheme.onPrimary),
            )
          : null,
    );
  }
}
