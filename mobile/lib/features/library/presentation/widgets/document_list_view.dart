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

/// Liste filtrable du fonds, ou d'une partie : la bibliothèque, une matière.
///
/// [scope] restreint les documents concernés une fois pour toutes ; les
/// filtres à cocher, le tri, le décompte et les états (chargement, vide,
/// erreur) sont communs.
class DocumentListView extends ConsumerStatefulWidget {
  const DocumentListView({
    super.key,
    this.scope,
    required this.noun,
    this.initialQuery = const DocumentQuery(),
    this.showDisciplineFilter = true,
    this.header,
  });

  /// Sans portée, la liste couvre tout le fonds partagé.
  final bool Function(LibraryDocument document)? scope;

  /// Pour le décompte : `('sujet', 'sujets')`.
  final (String, String) noun;

  /// Filtres déjà cochés à l'ouverture, quand un lien en désigne.
  final DocumentQuery initialQuery;
  final bool showDisciplineFilter;
  final Widget? header;

  @override
  ConsumerState<DocumentListView> createState() => _DocumentListViewState();
}

class _DocumentListViewState extends ConsumerState<DocumentListView> with AutomaticKeepAliveClientMixin {
  late DocumentQuery _query = widget.initialQuery;

  @override
  bool get wantKeepAlive => true;

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final library = ref.watch(libraryProvider);
    final stats = ref.watch(libraryStatsProvider).value ?? const {};
    final scope = widget.scope;

    return RefreshIndicator(
      onRefresh: () => ref.read(libraryProvider.notifier).refresh(),
      child: CustomScrollView(
        key: PageStorageKey(widget.noun),
        slivers: [
          if (widget.header != null) SliverToBoxAdapter(child: widget.header),
          if (library.hasValue)
            ..._results(
              scope == null ? library.requireValue : library.requireValue.where(scope).toList(),
              stats,
            )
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

  /// Raccourcis sous la barre de filtres : les familles de documents quand la
  /// liste en mêle plusieurs, sinon ce qui distingue le mieux les documents
  /// présents — épreuves, types d'ouvrage ou matières. Ils se cochent à
  /// plusieurs, comme dans la feuille de filtres.
  List<Widget> _shortcuts(List<LibraryDocument> documents) {
    final kinds = DocumentKind.values.where((kind) => documents.any((document) => document.kind == kind)).toList();
    final examTypes = ExamType.values.where((type) => documents.any((document) => document.exam?.type == type)).toList();
    final bookTypes = BookType.values.where((type) => documents.any((document) => document.book?.type == type)).toList();
    final disciplines =
        Discipline.values.where((value) => documents.any((document) => document.discipline == value)).toList();

    Widget chip({required String label, IconData? icon, required bool selected, required VoidCallback onTap}) => Padding(
          padding: const EdgeInsets.only(right: 8),
          child: FilterChip(
            avatar: icon == null ? null : Icon(icon, size: 16),
            label: Text(label),
            selected: selected,
            onSelected: (_) => onTap(),
          ),
        );

    if (kinds.length > 1) {
      return [
        for (final kind in kinds)
          chip(
            label: kind.plural,
            icon: kind.icon,
            selected: _query.kinds.contains(kind),
            onTap: () => setState(() => _query = _query.copyWith(kinds: toggled(_query.kinds, kind))),
          ),
      ];
    }
    if (examTypes.length > 1) {
      return [
        for (final type in examTypes)
          chip(
            label: type.short,
            selected: _query.examTypes.contains(type),
            onTap: () => setState(() => _query = _query.copyWith(examTypes: toggled(_query.examTypes, type))),
          ),
      ];
    }
    if (bookTypes.length > 1) {
      return [
        for (final type in bookTypes)
          chip(
            label: type.short,
            icon: type.icon,
            selected: _query.bookTypes.contains(type),
            onTap: () => setState(() => _query = _query.copyWith(bookTypes: toggled(_query.bookTypes, type))),
          ),
      ];
    }
    if (widget.showDisciplineFilter && disciplines.length > 1) {
      return [
        for (final discipline in disciplines)
          chip(
            label: discipline.label,
            icon: discipline.icon,
            selected: _query.disciplines.contains(discipline),
            onTap: () => setState(() => _query = _query.copyWith(disciplines: toggled(_query.disciplines, discipline))),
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
