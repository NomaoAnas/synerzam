import 'package:flutter/material.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/theme/app_theme.dart';

/// Message bref en bas de l'écran.
void showMessage(BuildContext context, String message, {bool isError = false}) {
  final colors = context.colors;
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(
      content: Row(
        children: [
          Icon(
            isError ? Icons.error_outline_rounded : Icons.check_circle_outline_rounded,
            color: isError ? colors.destructive.withValues(alpha: .9) : colors.inkForeground,
            size: 20,
          ),
          const SizedBox(width: 12),
          Expanded(child: Text(message)),
        ],
      ),
    ));
}

void showError(BuildContext context, Object error) => showMessage(context, describeError(error), isError: true);

/// Demande de confirmation avant une action qui ne se rattrape pas.
Future<bool> confirmAction(
  BuildContext context, {
  required String title,
  required String message,
  required String confirmLabel,
  bool destructive = false,
}) async {
  final colors = context.colors;
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      content: Text(message, style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground)),
      actionsPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      actions: [
        TextButton(
          onPressed: () => Navigator.pop(context, false),
          style: TextButton.styleFrom(foregroundColor: colors.foreground),
          child: const Text('Annuler'),
        ),
        FilledButton(
          onPressed: () => Navigator.pop(context, true),
          style: destructive ? FilledButton.styleFrom(backgroundColor: colors.destructive, foregroundColor: Colors.white) : null,
          child: Text(confirmLabel),
        ),
      ],
    ),
  );
  return confirmed ?? false;
}
