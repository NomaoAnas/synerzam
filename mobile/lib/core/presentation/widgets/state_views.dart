import 'package:flutter/material.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/theme/app_theme.dart';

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
            Container(
              width: compact ? 52 : 64,
              height: compact ? 52 : 64,
              decoration: BoxDecoration(color: colors.surface, shape: BoxShape.circle, border: Border.all(color: colors.border)),
              child: Icon(icon, color: colors.mutedForeground, size: compact ? 24 : 28),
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
              OutlinedButton(onPressed: onAction, child: Text(actionLabel!)),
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
      title: offline ? 'Pas de connexion' : 'Chargement impossible',
      message: describeError(error),
      actionLabel: onRetry == null ? null : 'Réessayer',
      onAction: onRetry,
      compact: compact,
    );
  }
}
