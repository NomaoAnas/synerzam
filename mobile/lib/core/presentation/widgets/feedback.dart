import 'package:flutter/material.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/i18n/i18n.dart';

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
  // Les deux boutons se partagent la largeur : ils vivent dans le contenu, la
  // zone d'actions de Material laissant à ses enfants une largeur libre.
  final confirmed = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      title: Text(title),
      contentPadding: const EdgeInsets.fromLTRB(24, 12, 24, 20),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(message, style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground)),
          const SizedBox(height: 22),
          Row(
            children: [
              Expanded(
                child: AppButton.secondary(
                  label: t('Annuler'),
                  size: AppButtonSize.medium,
                  expand: true,
                  onPressed: () => Navigator.pop(context, false),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AppButton(
                  label: confirmLabel,
                  size: AppButtonSize.medium,
                  expand: true,
                  variant: destructive ? AppButtonVariant.danger : AppButtonVariant.primary,
                  onPressed: () => Navigator.pop(context, true),
                ),
              ),
            ],
          ),
        ],
      ),
    ),
  );
  return confirmed ?? false;
}
