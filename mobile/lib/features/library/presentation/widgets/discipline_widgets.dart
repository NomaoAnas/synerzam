import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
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
    return Pressable(
      onTap: onTap,
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(
          color: pressed ? tint.withValues(alpha: .06) : colors.card,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: pressed ? tint.withValues(alpha: .5) : colors.border),
        ),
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
  final counts = <DocumentKind, int>{};
  for (final document in documents) {
    counts[document.kind] = (counts[document.kind] ?? 0) + 1;
  }
  return [
    for (final kind in DocumentKind.values)
      if ((counts[kind] ?? 0) > 0) plural(counts[kind]!, kind.noun.$1, kind.noun.$2),
  ].join(' · ');
}
