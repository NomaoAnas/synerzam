import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/features/library/presentation/widgets/filter_sheet.dart';
import 'package:synerzam/core/i18n/i18n.dart';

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
          child: ToggleChip(label: label, icon: icon, selected: selected, onTap: onTap),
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
        // Une dizaine de puces au plus : toutes construites d'un coup, pour
        // qu'une puce cochée hors de l'écran garde son état visible au retour.
        child: SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.fromLTRB(20, 10, 20, 10),
          child: Row(
            children: [
              _FilterButton(count: _query.activeFilterCount, onTap: openFilters),
              const SizedBox(width: 8),
              ToggleChip(
                label: _query.sort.label,
                icon: Icons.swap_vert_rounded,
                iconColor: colors.foreground,
                selected: false,
                onTap: openFilters,
              ),
              Container(
                width: 1,
                height: 22,
                margin: const EdgeInsets.symmetric(horizontal: 12),
                color: colors.border,
              ),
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
              AnimatedSwitcher(
                duration: Motion.quick,
                transitionBuilder: (child, animation) => ScaleTransition(scale: animation, child: child),
                child: _query.hasFilters
                    ? AppButton.ghost(
                        // Petit écran, texte agrandi : le libellé court laisse la place au compte.
                        label: MediaQuery.sizeOf(context).width < 360 ? t('Effacer') : t('Effacer les filtres'),
                        size: AppButtonSize.small,
                        icon: Icons.close_rounded,
                        onPressed: () => setState(() => _query = _query.cleared()),
                      )
                    : const SizedBox(height: 38),
              ),
            ],
          ),
        ),
      ),
      if (results.isEmpty)
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyState(
            icon: Icons.filter_alt_off_outlined,
            title: documents.isEmpty ? t('Rien pour l’instant') : t('Aucun résultat'),
            message: documents.isEmpty
                ? t('Les documents partagés apparaîtront ici.')
                : t('Essayez d’élargir vos filtres.'),
            actionLabel: _query.hasFilters ? t('Effacer les filtres') : null,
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

/// Bouton « Filtres » : sombre dès qu'un filtre est actif, avec leur nombre
/// dans une pastille qui rebondit à chaque changement.
class _FilterButton extends StatelessWidget {
  const _FilterButton({required this.count, required this.onTap});

  final int count;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final active = count > 0;
    final foreground = active ? colors.inkForeground : colors.foreground;
    return Pressable(
      onTap: onTap,
      scale: .93,
      semanticLabel: active ? t('Filtres, {0} actifs', [count]) : t('Filtres'),
      child: AnimatedContainer(
        duration: Motion.quick,
        height: 38,
        padding: EdgeInsets.only(left: 13, right: active ? 5 : 14),
        decoration: BoxDecoration(
          color: active ? colors.ink : colors.card,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: active ? colors.ink : colors.border),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.tune_rounded, size: 17, color: foreground),
            const SizedBox(width: 6),
            Text(t('Filtres'), style: context.text.labelMedium?.copyWith(color: foreground, fontWeight: FontWeight.w700)),
            if (active) ...[
              const SizedBox(width: 7),
              TweenAnimationBuilder<double>(
                key: ValueKey(count),
                tween: Tween(begin: .4, end: 1),
                duration: Motion.medium,
                curve: Curves.elasticOut,
                builder: (context, value, child) => Transform.scale(scale: value, child: child),
                child: Container(
                  constraints: const BoxConstraints(minWidth: 26),
                  height: 26,
                  alignment: Alignment.center,
                  padding: const EdgeInsets.symmetric(horizontal: 7),
                  decoration: BoxDecoration(color: colors.primary, borderRadius: BorderRadius.circular(999)),
                  child: Text(
                    '$count',
                    style: context.text.labelSmall?.copyWith(color: Colors.white, letterSpacing: 0),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
