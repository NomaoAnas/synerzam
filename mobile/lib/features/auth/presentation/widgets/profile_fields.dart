import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/labels.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Choix du profil : enseignant, étudiant, élève.
class RolePicker extends StatelessWidget {
  const RolePicker({super.key, required this.value, required this.onChanged, this.compact = false});

  final UserRole? value;
  final ValueChanged<UserRole> onChanged;
  final bool compact;

  @override
  Widget build(BuildContext context) => Column(
        children: [
          for (final (index, role) in UserRole.values.indexed)
            FadeSlideIn(
              index: index,
              child: SelectableRow(
                icon: role.icon,
                title: role.label,
                detail: compact ? null : role.description,
                selected: value == role,
                onTap: () => onChanged(role),
              ),
            ),
        ],
      );
}

/// Niveau d'études, selon le profil.
class LevelPicker extends StatelessWidget {
  const LevelPicker({super.key, required this.role, required this.value, required this.onChanged});

  final UserRole role;
  final String value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    if (role.levels.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(t('NIVEAU'), style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground)),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final (key, label) in role.levels)
              ToggleChip(label: label, selected: value == key, onTap: () => onChanged(key)),
          ],
        ),
      ],
    );
  }
}

class GenderPicker extends StatelessWidget {
  const GenderPicker({super.key, required this.value, required this.onChanged});

  final String? value;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          for (final (index, (key, label)) in genders.indexed) ...[
            if (index > 0) const SizedBox(width: 10),
            Expanded(
              child: SelectableCard(
                selected: value == key,
                onTap: () => onChanged(key),
                child: Center(child: Text(label, style: context.text.titleSmall)),
              ),
            ),
          ],
        ],
      );
}

/// Carte à sélectionner : elle s'enfonce sous le doigt, et son bord et son
/// fond passent à l'accent quand elle est choisie.
class SelectableCard extends StatelessWidget {
  const SelectableCard({super.key, required this.selected, required this.onTap, required this.child});

  final bool selected;
  final VoidCallback onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Pressable(
      onTap: onTap,
      scale: .95,
      child: AnimatedContainer(
        duration: Motion.medium,
        curve: Motion.curve,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
        decoration: BoxDecoration(
          color: selected ? colors.primarySoft : colors.card,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: selected ? colors.primary : colors.border, width: selected ? 1.5 : 1),
        ),
        child: child,
      ),
    );
  }
}
