import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';

/// Filtres et tri, dans une feuille qui monte du bas.
/// Le bouton annonce le nombre de résultats avant même de valider.
Future<DocumentQuery?> showFilterSheet(
  BuildContext context, {
  required DocumentQuery query,
  required List<LibraryDocument> documents,
  required Map<String, DocumentStats> stats,
  bool showDisciplines = true,
}) =>
    showModalBottomSheet<DocumentQuery>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => _FilterSheet(
        initial: query,
        documents: documents,
        stats: stats,
        showDisciplines: showDisciplines,
      ),
    );

class _FilterSheet extends StatefulWidget {
  const _FilterSheet({required this.initial, required this.documents, required this.stats, required this.showDisciplines});

  final DocumentQuery initial;
  final List<LibraryDocument> documents;
  final Map<String, DocumentStats> stats;
  final bool showDisciplines;

  @override
  State<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<_FilterSheet> {
  late DocumentQuery _query = widget.initial;

  @override
  Widget build(BuildContext context) {
    final documents = widget.documents;
    final hasExams = documents.any((document) => document.isExam);
    final disciplines = Discipline.values.where((value) => documents.any((document) => document.discipline == value));
    final formats = DocumentFormat.values.where((value) => documents.any((document) => document.format == value));
    final examTypes = ExamType.values.where((value) => documents.any((document) => document.exam?.type == value));
    final bookTypes = BookType.values.where((value) => documents.any((document) => document.book?.type == value));
    final years = documents.map((document) => document.exam?.year).whereType<int>().where((year) => year > 0).toSet().toList()
      ..sort((a, b) => b.compareTo(a));
    final count = _query.apply(documents, widget.stats).length;

    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .86),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 12, 4),
            child: Row(
              children: [
                Expanded(child: Text('Filtrer et trier', style: context.text.titleLarge)),
                TextButton(
                  onPressed: _query.hasFilters || _query.sort != DocumentSort.recent
                      ? () => setState(() => _query = const DocumentQuery())
                      : null,
                  child: const Text('Réinitialiser'),
                ),
              ],
            ),
          ),
          Flexible(
            child: ListView(
              shrinkWrap: true,
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
              children: [
                _Section(
                  title: 'Trier par',
                  children: [
                    for (final sort in DocumentSort.values)
                      _Choice(
                        label: sort.label,
                        selected: _query.sort == sort,
                        onTap: () => setState(() => _query = _query.copyWith(sort: sort)),
                      ),
                  ],
                ),
                if (hasExams && examTypes.isNotEmpty)
                  _Section(
                    title: 'Épreuve',
                    children: [
                      for (final type in examTypes)
                        _Choice(
                          label: type.label,
                          selected: _query.examType == type,
                          onTap: () => setState(
                            () => _query = _query.copyWith(examType: _query.examType == type ? null : type),
                          ),
                        ),
                    ],
                  ),
                if (hasExams && years.isNotEmpty)
                  _Section(
                    title: 'Année',
                    children: [
                      for (final year in years)
                        _Choice(
                          label: '$year',
                          selected: _query.year == year,
                          onTap: () => setState(() => _query = _query.copyWith(year: _query.year == year ? null : year)),
                        ),
                    ],
                  ),
                if (bookTypes.isNotEmpty)
                  _Section(
                    title: 'Type d’ouvrage',
                    children: [
                      for (final type in bookTypes)
                        _Choice(
                          label: type.label,
                          icon: type.icon,
                          selected: _query.bookType == type,
                          onTap: () => setState(
                            () => _query = _query.copyWith(bookType: _query.bookType == type ? null : type),
                          ),
                        ),
                    ],
                  ),
                if (widget.showDisciplines && disciplines.length > 1)
                  _Section(
                    title: 'Matière',
                    children: [
                      for (final discipline in disciplines)
                        _Choice(
                          label: discipline.label,
                          icon: discipline.icon,
                          selected: _query.discipline == discipline,
                          onTap: () => setState(
                            () => _query =
                                _query.copyWith(discipline: _query.discipline == discipline ? null : discipline),
                          ),
                        ),
                    ],
                  ),
                if (formats.length > 1)
                  _Section(
                    title: 'Format',
                    children: [
                      for (final format in formats)
                        _Choice(
                          label: format.label,
                          icon: format.icon,
                          selected: _query.format == format,
                          onTap: () =>
                              setState(() => _query = _query.copyWith(format: _query.format == format ? null : format)),
                        ),
                    ],
                  ),
              ],
            ),
          ),
          DecoratedBox(
            decoration: BoxDecoration(border: Border(top: BorderSide(color: context.colors.border))),
            child: SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                child: SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                    onPressed: () => Navigator.pop(context, _query),
                    child: Text(count == 0 ? 'Aucun résultat' : 'Afficher ${plural(count, 'résultat', 'résultats')}'),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 22),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title.toUpperCase(), style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground)),
            const SizedBox(height: 10),
            Wrap(spacing: 8, runSpacing: 8, children: children),
          ],
        ),
      );
}

class _Choice extends StatelessWidget {
  const _Choice({required this.label, required this.selected, required this.onTap, this.icon});

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => ChoiceChip(
        label: Text(label),
        avatar: icon == null ? null : Icon(icon, size: 16),
        selected: selected,
        onSelected: (_) => onTap(),
      );
}
