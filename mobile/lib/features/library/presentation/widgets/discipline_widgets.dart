import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';

/// Tuile d'une matière : pastille teintée, nom, nombre de documents.
class DisciplineTile extends StatelessWidget {
  const DisciplineTile({super.key, required this.discipline, required this.count, required this.onTap, this.detail});

  final Discipline discipline;
  final int count;
  final VoidCallback onTap;

  /// Répartition, dans Explorer : « 12 cours · 8 exercices · 3 sujets ».
  final String? detail;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final tint = discipline.colorFor(Theme.of(context).brightness);
    return Material(
      color: colors.card,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(Radii.lg),
        side: BorderSide(color: colors.border),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Stack(
          children: [
            // Filet de couleur, discret, à gauche.
            Positioned(left: 0, top: 14, bottom: 14, width: 3, child: ColoredBox(color: tint)),
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 14, 12, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(color: tint.withValues(alpha: .1), borderRadius: BorderRadius.circular(10)),
                    child: Icon(discipline.icon, color: tint, size: 20),
                  ),
                  const Spacer(),
                  Text(
                    discipline.label,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.titleSmall,
                  ),
                  const SizedBox(height: 2),
                  Text(
                    detail ?? plural(count, 'document', 'documents'),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Répartition d'une liste par famille : « 12 cours · 8 exercices · 3 sujets ».
String kindBreakdown(Iterable<LibraryDocument> documents) {
  var courses = 0, exercises = 0, exams = 0;
  for (final document in documents) {
    switch (document.kind) {
      case DocumentKind.course:
        courses++;
      case DocumentKind.exercise:
        exercises++;
      case DocumentKind.exam:
        exams++;
    }
  }
  return [
    if (courses > 0) plural(courses, 'cours', 'cours'),
    if (exercises > 0) plural(exercises, 'exercice', 'exercices'),
    if (exams > 0) plural(exams, 'sujet', 'sujets'),
  ].join(' · ');
}
