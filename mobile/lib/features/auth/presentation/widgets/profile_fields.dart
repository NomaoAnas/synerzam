import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/labels.dart';

/// Choix du profil : enseignant, étudiant, élève.
class RolePicker extends StatelessWidget {
  const RolePicker({super.key, required this.value, required this.onChanged, this.compact = false});

  final UserRole? value;
  final ValueChanged<UserRole> onChanged;
  final bool compact;

  @override
  Widget build(BuildContext context) => Column(
        children: [
          for (final role in UserRole.values)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: SelectableCard(
                selected: value == role,
                onTap: () => onChanged(role),
                child: Row(
                  children: [
                    Icon(role.icon, color: value == role ? context.colors.primaryStrong : context.colors.foreground),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(role.label, style: context.text.titleSmall),
                          if (!compact)
                            Text(
                              role.description,
                              style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground),
                            ),
                        ],
                      ),
                    ),
                  ],
                ),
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
        Text('NIVEAU', style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground)),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final (key, label) in role.levels)
              ChoiceChip(label: Text(label), selected: value == key, onSelected: (_) => onChanged(key)),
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

/// Carte à sélectionner : bord et fond à l'accent quand elle est choisie.
class SelectableCard extends StatelessWidget {
  const SelectableCard({super.key, required this.selected, required this.onTap, required this.child});

  final bool selected;
  final VoidCallback onTap;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return AnimatedContainer(
      duration: Motion.medium,
      curve: Motion.curve,
      decoration: BoxDecoration(
        color: selected ? colors.primarySoft : colors.card,
        borderRadius: BorderRadius.circular(Radii.lg),
        border: Border.all(color: selected ? colors.primary : colors.border, width: selected ? 1.5 : 1),
      ),
      child: Material(
        type: MaterialType.transparency,
        child: InkWell(
          borderRadius: BorderRadius.circular(Radii.lg),
          onTap: onTap,
          child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15), child: child),
        ),
      ),
    );
  }
}
