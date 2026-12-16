import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Informations d'un sujet : type d'épreuve, année, session, série.
class ExamFields extends StatelessWidget {
  const ExamFields({
    super.key,
    required this.type,
    required this.year,
    required this.session,
    required this.track,
    required this.onTypeChanged,
    required this.onYearChanged,
    required this.onSessionChanged,
  });

  final ExamType type;
  final int year;
  final String? session;
  final TextEditingController track;
  final ValueChanged<ExamType> onTypeChanged;
  final ValueChanged<int> onYearChanged;
  final ValueChanged<String?> onSessionChanged;

  @override
  Widget build(BuildContext context) {
    final years = examYears();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(t('TYPE D’ÉPREUVE'), style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground)),
        const SizedBox(height: 10),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final value in ExamType.values)
              ToggleChip(label: value.label, selected: type == value, onTap: () => onTypeChanged(value)),
          ],
        ),
        const SizedBox(height: 18),
        Row(
          children: [
            Expanded(
              child: DropdownButtonFormField<int>(
                initialValue: years.contains(year) ? year : years.first,
                decoration: InputDecoration(labelText: t('Année')),
                items: [for (final value in years) DropdownMenuItem(value: value, child: Text('$value'))],
                onChanged: (value) {
                  if (value != null) onYearChanged(value);
                },
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              flex: 2,
              child: DropdownButtonFormField<String?>(
                initialValue: session,
                isExpanded: true,
                decoration: InputDecoration(labelText: t('Session')),
                items: [
                  DropdownMenuItem<String?>(value: null, child: Text(t('Non précisée'))),
                  for (final value in examSessions) DropdownMenuItem(value: value, child: Text(t(value))),
                ],
                onChanged: onSessionChanged,
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        TextField(
          controller: track,
          textCapitalization: TextCapitalization.sentences,
          decoration: InputDecoration(labelText: t('Série ou section (facultatif)'), hintText: t('Sciences expérimentales, D, C…')),
        ),
      ],
    );
  }
}

/// Titre d'une partie de formulaire, numérotée.
class FormStepHeader extends StatelessWidget {
  const FormStepHeader({super.key, required this.number, required this.title, this.subtitle});

  final int number;
  final String title;
  final String? subtitle;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 28,
            height: 28,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: colors.primarySoft, shape: BoxShape.circle),
            child: Text('$number', style: context.text.labelLarge?.copyWith(color: colors.primaryStrong)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: context.text.titleMedium),
                if (subtitle != null)
                  Text(subtitle!, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
