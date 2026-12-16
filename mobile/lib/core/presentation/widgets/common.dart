import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/i18n/i18n.dart';

export 'package:synerzam/core/presentation/widgets/buttons.dart';

/// Logotype SynerZam : le monogramme, suivi du nom. En thème sombre, le
/// monogramme passe à sa version aux traits clairs.
class SynerZamLogo extends StatelessWidget {
  const SynerZamLogo({super.key, this.size = 34, this.showName = true});

  final double size;
  final bool showName;

  /// Réduit plutôt que tronqué quand la place manque (petit écran, grand texte).
  @override
  Widget build(BuildContext context) => FittedBox(
        fit: BoxFit.scaleDown,
        alignment: Alignment.centerLeft,
        child: _row(context),
      );

  Widget _row(BuildContext context) => Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Image.asset(
            context.isDark ? 'assets/images/logo_dark.png' : 'assets/images/logo.png',
            width: size,
            height: size,
            fit: BoxFit.contain,
          ),
          if (showName) ...[
            SizedBox(width: size * .25),
            Text(
              'SynerZam',
              style: AppTheme.display(
                fontSize: size * .62,
                fontWeight: FontWeight.w700,
                color: context.colors.foreground,
              ).copyWith(letterSpacing: -.3),
            ),
          ],
        ],
      );
}

/// Titre de section : une ligne, un sous-titre facultatif, un lien « Tout voir ».
class SectionHeader extends StatelessWidget {
  const SectionHeader({super.key, required this.title, this.subtitle, this.actionLabel, this.onAction});

  final String title;
  final String? subtitle;
  /// Par défaut, « Tout voir ».
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 4, 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.text.titleLarge),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(subtitle!, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                ],
              ],
            ),
          ),
          if (onAction != null)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: AppButton.ghost(
                label: actionLabel ?? t('Tout voir'),
                onPressed: onAction,
                size: AppButtonSize.small,
                trailingIcon: Icons.arrow_forward_rounded,
              ),
            ),
        ],
      ),
    );
  }
}

/// Petite étiquette : format, famille, épreuve.
class Tag extends StatelessWidget {
  const Tag({super.key, required this.label, this.icon, this.color, this.background});

  final String label;
  final IconData? icon;
  final Color? color;
  final Color? background;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final foreground = color ?? colors.mutedForeground;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: background ?? colors.surface,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[Icon(icon, size: 13, color: foreground), const SizedBox(width: 4)],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.labelSmall?.copyWith(color: foreground, letterSpacing: .2),
            ),
          ),
        ],
      ),
    );
  }
}

/// Avatar à initiales, teinté de l'accent.
class InitialsAvatar extends StatelessWidget {
  const InitialsAvatar({super.key, required this.initials, this.size = 40, this.imageUrl});

  final String initials;
  final double size;
  final String? imageUrl;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: colors.primarySoft,
      foregroundImage: imageUrl == null ? null : NetworkImage(imageUrl!),
      child: Text(
        initials,
        style: context.text.labelLarge?.copyWith(color: colors.primaryStrong, fontSize: size * .36, fontWeight: FontWeight.w700),
      ),
    );
  }
}

/// Bloc à bord fin, fond clair : l'unité visuelle des réglages et fiches.
class Panel extends StatelessWidget {
  const Panel({super.key, required this.child, this.padding = const EdgeInsets.all(16), this.color});

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? color;

  @override
  Widget build(BuildContext context) => Container(
        padding: padding,
        decoration: BoxDecoration(
          color: color ?? context.colors.card,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: context.colors.border),
        ),
        child: child,
      );
}

/// Apparition douce, décalée selon la position : les listes se posent
/// progressivement plutôt que d'un bloc.
class FadeSlideIn extends StatelessWidget {
  const FadeSlideIn({super.key, required this.child, this.index = 0, this.offset = 14});

  final Widget child;
  final int index;
  final double offset;

  @override
  Widget build(BuildContext context) {
    final delay = (index.clamp(0, 8)) * 70;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 0, end: 1),
      duration: Duration(milliseconds: 560 + delay),
      curve: Interval(delay / (560 + delay), 1, curve: Motion.curve),
      builder: (context, value, child) => Opacity(
        opacity: value,
        child: Transform.translate(offset: Offset(0, (1 - value) * offset), child: child),
      ),
      child: child,
    );
  }
}
