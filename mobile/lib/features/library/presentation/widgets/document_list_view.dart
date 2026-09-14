import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/features/library/presentation/widgets/filter_sheet.dart';

/// Liste filtrable d'une partie du fonds : la bibliothèque, une matière.
///
/// [scope] choisit les documents concernés ; la barre de filtres, le tri,
/// le décompte et les états (chargement, vide, erreur) sont communs.
class DocumentListView extends ConsumerStatefulWidget {
  const DocumentListView({
    super.key,
    required this.scope,
    required this.noun,
    this.showDisciplineFilter = true,
    this.header,
  });

  final bool Function(LibraryDocument document) scope;

  /// Pour le décompte : `('sujet', 'sujets')`.
  final (String, String) noun;
  final bool showDisciplineFilter;
  final Widget? header;

  @override
  ConsumerState<DocumentListView> createState() => _DocumentListViewState();
}

class _DocumentListViewState extends ConsumerState<DocumentListView> with AutomaticKeepAliveClientMixin {
  DocumentQuery _query = const DocumentQuery();

  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final library = ref.watch(libraryProvider);
    final stats = ref.watch(libraryStatsProvider).value ?? const {};

    return RefreshIndicator(
      onRefresh: () => ref.read(libraryProvider.notifier).refresh(),
      child: CustomScrollView(
        key: PageStorageKey(widget.noun),
        slivers: [
          if (widget.header != null) SliverToBoxAdapter(child: widget.header),
          if (library.hasValue)
            ..._results(library.requireValue.where(widget.scope).toList(), stats)
          else if (library.hasError)
            SliverFillRemaining(
              hasScrollBody: false,
              child: ErrorView(error: library.error!, onRetry: () => ref.invalidate(libraryProvider)),
            )
          else
            const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.only(top: 12), child: DocumentListSkeleton())),
        ],
      ),
    );
  }

  /// Raccourcis sous la barre de filtres : les types d'épreuve pour les sujets,
  /// les types d'ouvrage pour les ouvrages, sinon les matières.
  List<Widget> _shortcuts(List<LibraryDocument> documents) {
    final examTypes = ExamType.values.where((type) => documents.any((document) => document.exam?.type == type)).toList();
    final bookTypes = BookType.values.where((type) => documents.any((document) => document.book?.type == type)).toList();
    final disciplines =
        Discipline.values.where((value) => documents.any((document) => document.discipline == value)).toList();

    Widget chip({required String label, IconData? icon, required bool selected, required ValueChanged<bool> onSelected}) =>
        Padding(
          padding: const EdgeInsets.only(right: 8),
          child: ChoiceChip(
            avatar: icon == null ? null : Icon(icon, size: 16),
            label: Text(label),
            selected: selected,
            onSelected: onSelected,
          ),
        );

    if (examTypes.length > 1) {
      return [
        for (final type in examTypes)
          chip(
            label: type.short,
            selected: _query.examType == type,
            onSelected: (selected) => setState(() => _query = _query.copyWith(examType: selected ? type : null)),
          ),
      ];
    }
    if (bookTypes.length > 1) {
      return [
        for (final type in bookTypes)
          chip(
            label: type.short,
            icon: type.icon,
            selected: _query.bookType == type,
            onSelected: (selected) => setState(() => _query = _query.copyWith(bookType: selected ? type : null)),
          ),
      ];
    }
    if (widget.showDisciplineFilter && disciplines.length > 1) {
      return [
        for (final discipline in disciplines)
          chip(
            label: discipline.label,
            icon: discipline.icon,
            selected: _query.discipline == discipline,
            onSelected: (selected) =>
                setState(() => _query = _query.copyWith(discipline: selected ? discipline : null)),
          ),
      ];
    }
    return const [];
  }

  List<Widget> _results(List<LibraryDocument> documents, Map<String, DocumentStats> stats) {
    final results = _query.apply(documents, stats);
    final colors = context.colors;

    Future<void> openFilters() async {
      final next = await showFilterSheet(
        context,
        query: _query,
        documents: documents,
        stats: stats,
        showDisciplines: widget.showDisciplineFilter,
      );
      if (next != null) setState(() => _query = next);
    }

    return [
      SliverToBoxAdapter(
        child: SizedBox(
          height: 56,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(20, 10, 20, 8),
            children: [
              ActionChip(
                avatar: Icon(Icons.tune_rounded, size: 17, color: colors.foreground),
                label: Text(_query.activeFilterCount > 0 ? 'Filtres · ${_query.activeFilterCount}' : 'Filtres'),
                onPressed: openFilters,
              ),
              const SizedBox(width: 8),
              ActionChip(
                avatar: Icon(Icons.swap_vert_rounded, size: 17, color: colors.foreground),
                label: Text(_query.sort.label),
                onPressed: openFilters,
              ),
              const SizedBox(width: 12),
              ..._shortcuts(documents),
            ],
          ),
        ),
      ),
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 12, 4),
          child: Row(
            children: [
              Expanded(
                child: AnimatedSwitcher(
                  duration: Motion.medium,
                  child: Text(
                    plural(results.length, widget.noun.$1, widget.noun.$2),
                    key: ValueKey(results.length),
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ),
              ),
              if (_query.hasFilters)
                TextButton(onPressed: () => setState(() => _query = _query.cleared()), child: const Text('Effacer les filtres')),
            ],
          ),
        ),
      ),
      if (results.isEmpty)
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyState(
            icon: Icons.filter_alt_off_outlined,
            title: documents.isEmpty ? 'Rien pour l’instant' : 'Aucun résultat',
            message: documents.isEmpty
                ? 'Les documents partagés apparaîtront ici.'
                : 'Essayez d’élargir vos filtres.',
            actionLabel: _query.hasFilters ? 'Effacer les filtres' : null,
            onAction: _query.hasFilters ? () => setState(() => _query = _query.cleared()) : null,
          ),
        )
      else
        SliverList.separated(
          itemCount: results.length,
          separatorBuilder: (_, _) => const Divider(indent: 104, endIndent: 20),
          itemBuilder: (context, index) => DocumentTile(document: results[index], stats: stats[results[index].id]),
        ),
      const SliverToBoxAdapter(child: SizedBox(height: 24)),
    ];
  }
}
