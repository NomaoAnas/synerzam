import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';

/// Choix de la diffusion : public, privé avec code, ou personnel.
class VisibilityPicker extends StatelessWidget {
  const VisibilityPicker({super.key, required this.value, required this.onChanged});

  final DocumentVisibility value;
  final ValueChanged<DocumentVisibility> onChanged;

  @override
  Widget build(BuildContext context) => Column(
        children: [
          for (final visibility in DocumentVisibility.values)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: _VisibilityTile(
                visibility: visibility,
                selected: value == visibility,
                onTap: () => onChanged(visibility),
              ),
            ),
        ],
      );
}

class _VisibilityTile extends StatelessWidget {
  const _VisibilityTile({required this.visibility, required this.selected, required this.onTap});

  final DocumentVisibility visibility;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return AnimatedContainer(
      duration: Motion.medium,
      curve: Motion.curve,
      decoration: BoxDecoration(
        color: selected ? colors.primarySoft : colors.card,
        borderRadius: BorderRadius.circular(Radii.md),
        border: Border.all(color: selected ? colors.primary : colors.border),
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: BorderRadius.circular(Radii.md),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Row(
              children: [
                Icon(visibility.icon, color: selected ? colors.primaryStrong : colors.foreground, size: 22),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(visibility.label, style: context.text.titleSmall),
                      Text(
                        visibility.description,
                        style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                Icon(
                  selected ? Icons.radio_button_checked_rounded : Icons.radio_button_off_rounded,
                  color: selected ? colors.primary : colors.input,
                  size: 22,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
