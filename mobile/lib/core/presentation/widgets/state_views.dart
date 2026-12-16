import 'package:flutter/material.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Écran ou bloc vide : dire ce qui manque, et proposer la suite.
class EmptyState extends StatelessWidget {
  const EmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.message,
    this.actionLabel,
    this.onAction,
    this.compact = false,
  });

  final IconData icon;
  final String title;
  final String? message;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Center(
      child: Padding(
        padding: EdgeInsets.symmetric(horizontal: 32, vertical: compact ? 24 : 48),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // L'icône se pose avec un petit rebond : un état vide n'a pas à être triste.
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: Motion.slow,
              curve: Curves.elasticOut,
              builder: (context, value, child) => Transform.scale(scale: .6 + value * .4, child: child),
              child: Container(
                width: compact ? 56 : 72,
                height: compact ? 56 : 72,
                decoration: BoxDecoration(
                  color: colors.primarySoft,
                  borderRadius: BorderRadius.circular(compact ? 18 : 24),
                ),
                child: Icon(icon, color: colors.primaryStrong, size: compact ? 26 : 32),
              ),
            ),
            const SizedBox(height: 18),
            Text(title, textAlign: TextAlign.center, style: context.text.titleMedium),
            if (message != null) ...[
              const SizedBox(height: 6),
              Text(
                message!,
                textAlign: TextAlign.center,
                style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground),
              ),
            ],
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 20),
              AppButton.secondary(label: actionLabel!, onPressed: onAction, size: AppButtonSize.medium),
            ],
          ],
        ),
      ),
    );
  }
}

/// Erreur affichée à la place d'un contenu, avec de quoi réessayer.
class ErrorView extends StatelessWidget {
  const ErrorView({super.key, required this.error, this.onRetry, this.compact = false});

  final Object error;
  final VoidCallback? onRetry;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final offline = error is NetworkFailure;
    return EmptyState(
      icon: offline ? Icons.wifi_off_rounded : Icons.error_outline_rounded,
      title: offline ? t('Pas de connexion') : t('Chargement impossible'),
      message: describeError(error),
      actionLabel: onRetry == null ? null : t('Réessayer'),
      onAction: onRetry,
      compact: compact,
    );
  }
}
