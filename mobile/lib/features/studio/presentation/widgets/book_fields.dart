import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Fiche d'un ouvrage : type, auteur, éditeur, année.
class BookFields extends StatelessWidget {
  const BookFields({
    super.key,
    required this.type,
    required this.onTypeChanged,
    required this.author,
    required this.publisher,
    required this.year,
    required this.onYearChanged,
    this.showTypeError = false,
  });

  final BookType? type;
  final ValueChanged<BookType> onTypeChanged;
  final TextEditingController author;
  final TextEditingController publisher;
  final int? year;
  final ValueChanged<int?> onYearChanged;
  final bool showTypeError;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final now = DateTime.now().year;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Text(t('TYPE'), style: context.text.labelSmall?.copyWith(color: colors.mutedForeground)),
            if (showTypeError) ...[
              const SizedBox(width: 8),
              Text(t('Choisissez un type'), style: context.text.bodySmall?.copyWith(color: colors.destructive)),
            ],
          ],
        ),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final value in BookType.values)
              ToggleChip(
                icon: value.icon,
                label: value.label,
                selected: type == value,
                onTap: () => onTypeChanged(value),
              ),
          ],
        ),
        AnimatedSize(
          duration: Motion.medium,
          curve: Motion.curve,
          child: type == null
              ? const SizedBox(width: double.infinity)
              : Padding(
                  padding: const EdgeInsets.only(top: 8),
                  child: Text(type!.description, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                ),
        ),
        const SizedBox(height: 18),
        TextField(
          controller: author,
          textCapitalization: TextCapitalization.words,
          decoration: InputDecoration(
            labelText: t('Auteur de l’ouvrage (facultatif)'),
            hintText: t('Victor Hugo, Larousse, votre nom…'),
          ),
        ),
        const SizedBox(height: 12),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              flex: 3,
              child: TextField(
                controller: publisher,
                textCapitalization: TextCapitalization.words,
                decoration: InputDecoration(labelText: t('Éditeur (facultatif)')),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              flex: 2,
              child: DropdownButtonFormField<int?>(
                initialValue: year,
                isExpanded: true,
                decoration: InputDecoration(labelText: t('Année')),
                items: [
                  const DropdownMenuItem<int?>(value: null, child: Text('—')),
                  for (var value = now; value >= now - 100; value--)
                    DropdownMenuItem<int?>(value: value, child: Text('$value')),
                ],
                onChanged: onYearChanged,
              ),
            ),
          ],
        ),
      ],
    );
  }
}

/// « J'ai le droit de partager cet ouvrage » : exigé pour diffuser un ouvrage.
class SharingRightsCheck extends StatelessWidget {
  const SharingRightsCheck({super.key, required this.value, required this.onChanged, this.highlight = false});

  final bool value;
  final ValueChanged<bool> onChanged;
  final bool highlight;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return AnimatedContainer(
      duration: Motion.medium,
      decoration: BoxDecoration(
        color: highlight && !value ? colors.destructive.withValues(alpha: .06) : colors.surface,
        borderRadius: BorderRadius.circular(Radii.md),
        border: Border.all(color: highlight && !value ? colors.destructive : colors.border),
      ),
      child: CheckboxListTile(
        value: value,
        onChanged: (checked) => onChanged(checked ?? false),
        controlAffinity: ListTileControlAffinity.leading,
        contentPadding: const EdgeInsets.symmetric(horizontal: 8),
        title: Text(t('J’ai le droit de partager cet ouvrage'), style: context.text.titleSmall),
        subtitle: Text(
          t('Domaine public, licence libre, ou votre propre travail. N’y déposez pas un ouvrage protégé '
          'par le droit d’auteur.'),
          style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
        ),
      ),
    );
  }
}
