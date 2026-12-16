import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/core/i18n/i18n.dart';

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

/// Tout se coche, et plusieurs cases d'un même filtre s'additionnent : trois
/// matières et deux formats donnent une seule liste. Chaque case annonce le
/// nombre de documents qu'elle ajoute — les autres filtres comptent, mais pas
/// celui que l'on compte — et seules les cases qui mènent quelque part sont
/// proposées.
class _FilterSheetState extends State<_FilterSheet> {
  late DocumentQuery _query = widget.initial;

  @override
  Widget build(BuildContext context) {
    final documents = widget.documents;

    // Un vivier par filtre : la liste telle qu'elle serait sans ce filtre.
    final kindPool = _query.copyWith(kinds: const {}).apply(documents);
    final disciplinePool = _query.copyWith(disciplines: const {}).apply(documents);
    final formatPool = _query.copyWith(formats: const {}).apply(documents);
    final examPool = _query.copyWith(examTypes: const {}).apply(documents);
    final yearPool = _query.copyWith(years: const {}).apply(documents);
    final bookPool = _query.copyWith(bookTypes: const {}).apply(documents);

    int count(List<LibraryDocument> pool, bool Function(LibraryDocument) test) => pool.where(test).length;

    final kinds = DocumentKind.values
        .where((kind) => count(kindPool, (d) => d.kind == kind) > 0 || _query.kinds.contains(kind))
        .toList();
    final disciplines = Discipline.values
        .where((value) => count(disciplinePool, (d) => d.discipline == value) > 0 || _query.disciplines.contains(value))
        .toList();
    final formats = DocumentFormat.values
        .where((value) => count(formatPool, (d) => d.format == value) > 0 || _query.formats.contains(value))
        .toList();
    final examTypes = ExamType.values
        .where((value) => count(examPool, (d) => d.exam?.type == value) > 0 || _query.examTypes.contains(value))
        .toList();
    final bookTypes = BookType.values
        .where((value) => count(bookPool, (d) => d.book?.type == value) > 0 || _query.bookTypes.contains(value))
        .toList();
    final years = {
      ...yearPool.map((document) => document.exam?.year).whereType<int>().where((year) => year > 0),
      ..._query.years,
    }.toList()
      ..sort((a, b) => b.compareTo(a));

    final results = _query.apply(documents, widget.stats).length;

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
                Expanded(child: Text(t('Filtrer et trier'), style: context.text.titleLarge)),
                AppButton.ghost(
                  label: t('Réinitialiser'),
                  size: AppButtonSize.small,
                  icon: Icons.restart_alt_rounded,
                  onPressed: _query.hasFilters || _query.sort != DocumentSort.recent
                      ? () => setState(() => _query = const DocumentQuery())
                      : null,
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
                  title: t('Trier par'),
                  // Choix unique : la pastille glisse d'un tri à l'autre.
                  child: SlidingChoices<DocumentSort>(
                    padding: EdgeInsets.zero,
                    options: [for (final sort in DocumentSort.values) ChoiceOption(value: sort, label: sort.label)],
                    selected: _query.sort,
                    onChanged: (sort) => setState(() => _query = _query.copyWith(sort: sort)),
                  ),
                ),
                if (kinds.length > 1)
                  _Section(
                    title: t('Type de document'),
                    selected: _query.kinds.length,
                    onClear: () => setState(() => _query = _query.copyWith(kinds: const {})),
                    children: [
                      for (final kind in kinds)
                        _Choice(
                          label: kind.plural,
                          icon: kind.icon,
                          count: count(kindPool, (d) => d.kind == kind),
                          selected: _query.kinds.contains(kind),
                          onTap: () => setState(() => _query = _query.copyWith(kinds: toggled(_query.kinds, kind))),
                        ),
                    ],
                  ),
                if (widget.showDisciplines && disciplines.length > 1)
                  _Section(
                    title: t('Matière'),
                    selected: _query.disciplines.length,
                    onClear: () => setState(() => _query = _query.copyWith(disciplines: const {})),
                    children: [
                      for (final discipline in disciplines)
                        _Choice(
                          label: discipline.label,
                          icon: discipline.icon,
                          count: count(disciplinePool, (d) => d.discipline == discipline),
                          selected: _query.disciplines.contains(discipline),
                          onTap: () => setState(
                            () => _query = _query.copyWith(disciplines: toggled(_query.disciplines, discipline)),
                          ),
                        ),
                    ],
                  ),
                if (formats.length > 1)
                  _Section(
                    title: t('Format'),
                    selected: _query.formats.length,
                    onClear: () => setState(() => _query = _query.copyWith(formats: const {})),
                    children: [
                      for (final format in formats)
                        _Choice(
                          label: format.label,
                          icon: format.icon,
                          count: count(formatPool, (d) => d.format == format),
                          selected: _query.formats.contains(format),
                          onTap: () =>
                              setState(() => _query = _query.copyWith(formats: toggled(_query.formats, format))),
                        ),
                    ],
                  ),
                // Les deux sections suivantes n'existent que s'il y a des sujets
                if (examTypes.isNotEmpty)
                  _Section(
                    title: t('Épreuve'),
                    selected: _query.examTypes.length,
                    onClear: () => setState(() => _query = _query.copyWith(examTypes: const {})),
                    children: [
                      for (final type in examTypes)
                        _Choice(
                          label: type.label,
                          count: count(examPool, (d) => d.exam?.type == type),
                          selected: _query.examTypes.contains(type),
                          onTap: () =>
                              setState(() => _query = _query.copyWith(examTypes: toggled(_query.examTypes, type))),
                        ),
                    ],
                  ),
                if (years.isNotEmpty)
                  _Section(
                    title: t('Année'),
                    selected: _query.years.length,
                    onClear: () => setState(() => _query = _query.copyWith(years: const {})),
                    children: [
                      for (final year in years)
                        _Choice(
                          label: '$year',
                          count: count(yearPool, (d) => d.exam?.year == year),
                          selected: _query.years.contains(year),
                          onTap: () => setState(() => _query = _query.copyWith(years: toggled(_query.years, year))),
                        ),
                    ],
                  ),
                if (bookTypes.isNotEmpty)
                  _Section(
                    title: t('Type d’ouvrage'),
                    selected: _query.bookTypes.length,
                    onClear: () => setState(() => _query = _query.copyWith(bookTypes: const {})),
                    children: [
                      for (final type in bookTypes)
                        _Choice(
                          label: type.short,
                          icon: type.icon,
                          count: count(bookPool, (d) => d.book?.type == type),
                          selected: _query.bookTypes.contains(type),
                          onTap: () =>
                              setState(() => _query = _query.copyWith(bookTypes: toggled(_query.bookTypes, type))),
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
                child: AppButton(
                  label: results == 0 ? t('Aucun résultat') : t('Afficher {0}', [plural(results, 'résultat', 'résultats')]),
                  trailingIcon: Icons.arrow_forward_rounded,
                  expand: true,
                  onPressed: () => Navigator.pop(context, _query),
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
  const _Section({required this.title, this.children = const [], this.child, this.selected = 0, this.onClear});

  final String title;
  final List<Widget> children;

  /// Contenu libre, à la place des cases.
  final Widget? child;

  /// Nombre de cases cochées : au-delà de zéro, le groupe s'efface d'un geste.
  final int selected;
  final VoidCallback? onClear;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 22),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Expanded(
                  child: Text(
                    title.toUpperCase(),
                    style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground),
                  ),
                ),
                if (selected > 0 && onClear != null)
                  AppButton.ghost(label: t('Effacer'), size: AppButtonSize.small, onPressed: onClear)
                else
                  const SizedBox(height: 38),
              ],
            ),
            const SizedBox(height: 6),
            child ?? Wrap(spacing: 8, runSpacing: 8, children: children),
          ],
        ),
      );
}

/// Une case à cocher : plusieurs peuvent l'être en même temps.
class _Choice extends StatelessWidget {
  const _Choice({required this.label, required this.count, required this.selected, required this.onTap, this.icon});

  final String label;
  final int count;
  final bool selected;
  final VoidCallback onTap;
  final IconData? icon;

  @override
  Widget build(BuildContext context) => ToggleChip(
        label: label,
        icon: icon,
        count: count > 0 ? count : null,
        selected: selected,
        onTap: onTap,
      );
}
