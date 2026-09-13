import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';

/// Recherche dans tout le fonds : titre, description, auteur.
class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key, this.requestedQuery});

  final String? requestedQuery;

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  late final _controller = TextEditingController(text: widget.requestedQuery ?? '');
  final _focus = FocusNode();
  DocumentKind? _kind;

  @override
  void didUpdateWidget(SearchScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    final query = widget.requestedQuery;
    if (query != null && query != oldWidget.requestedQuery) _controller.text = query;
  }

  @override
  void dispose() {
    _controller.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final library = ref.watch(libraryProvider);
    final stats = ref.watch(libraryStatsProvider).value ?? const {};
    final colors = context.colors;

    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
              child: ValueListenableBuilder(
                valueListenable: _controller,
                builder: (context, value, _) => TextField(
                  controller: _controller,
                  focusNode: _focus,
                  textInputAction: TextInputAction.search,
                  onTapOutside: (_) => _focus.unfocus(),
                  decoration: InputDecoration(
                    hintText: 'Un cours, un sujet, un auteur…',
                    prefixIcon: const Padding(
                      padding: EdgeInsets.only(left: 6),
                      child: Icon(Icons.search_rounded),
                    ),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(999),
                      borderSide: BorderSide(color: colors.border),
                    ),
                    enabledBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(999),
                      borderSide: BorderSide(color: colors.border),
                    ),
                    focusedBorder: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(999),
                      borderSide: BorderSide(color: colors.primary, width: 1.4),
                    ),
                    suffixIcon: value.text.isEmpty
                        ? null
                        : IconButton(
                            tooltip: 'Effacer',
                            icon: const Icon(Icons.close_rounded),
                            onPressed: () {
                              _controller.clear();
                              _focus.requestFocus();
                            },
                          ),
                  ),
                ),
              ),
            ),
            Expanded(
              child: ValueListenableBuilder(
                valueListenable: _controller,
                builder: (context, value, _) {
                  if (!library.hasValue) {
                    return library.hasError
                        ? ErrorView(error: library.error!, onRetry: () => ref.invalidate(libraryProvider))
                        : const DocumentListSkeleton();
                  }
                  final documents = library.requireValue;
                  final term = value.text.trim();
                  if (term.isEmpty) return _Suggestions(documents: documents, stats: stats, onSearch: _search);

                  final matches = DocumentQuery(search: term).apply(documents, stats);
                  final results = _kind == null ? matches : matches.where((document) => document.kind == _kind).toList();

                  return CustomScrollView(
                    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                    slivers: [
                      SliverToBoxAdapter(
                        child: SizedBox(
                          height: 50,
                          child: ListView(
                            scrollDirection: Axis.horizontal,
                            padding: const EdgeInsets.fromLTRB(20, 6, 20, 6),
                            children: [
                              for (final kind in <DocumentKind?>[null, ...DocumentKind.values])
                                Padding(
                                  padding: const EdgeInsets.only(right: 8),
                                  child: ChoiceChip(
                                    label: Text(
                                      '${kind?.plural ?? 'Tout'} · ${matches.where((document) => kind == null || document.kind == kind).length}',
                                    ),
                                    selected: _kind == kind,
                                    onSelected: (_) => setState(() => _kind = kind),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                      if (results.isEmpty)
                        SliverFillRemaining(
                          hasScrollBody: false,
                          child: EmptyState(
                            icon: Icons.search_off_rounded,
                            title: 'Aucun résultat pour « $term »',
                            message: 'Vérifiez l’orthographe ou essayez un mot plus général.',
                          ),
                        )
                      else ...[
                        SliverToBoxAdapter(
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(20, 6, 20, 4),
                            child: Text(
                              plural(results.length, 'résultat', 'résultats'),
                              style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                            ),
                          ),
                        ),
                        SliverList.separated(
                          itemCount: results.length,
                          separatorBuilder: (_, _) => const Divider(indent: 104, endIndent: 20),
                          itemBuilder: (context, index) =>
                              DocumentTile(document: results[index], stats: stats[results[index].id]),
                        ),
                        const SliverToBoxAdapter(child: SizedBox(height: 24)),
                      ],
                    ],
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _search(String term) {
    _controller.text = term;
    _controller.selection = TextSelection.collapsed(offset: term.length);
    _focus.unfocus();
  }
}

/// Avant de taper : des matières et les documents les plus lus.
class _Suggestions extends StatelessWidget {
  const _Suggestions({required this.documents, required this.stats, required this.onSearch});

  final List<LibraryDocument> documents;
  final Map<String, DocumentStats> stats;
  final ValueChanged<String> onSearch;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final popular = [...documents]
      ..sort((a, b) => (stats[b.id]?.views ?? 0).compareTo(stats[a.id]?.views ?? 0));
    final disciplines = Discipline.values.where((value) => documents.any((document) => document.discipline == value));

    return ListView(
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: const EdgeInsets.only(top: 12, bottom: 24),
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Text('MATIÈRES', style: context.text.labelSmall?.copyWith(color: colors.mutedForeground)),
        ),
        const SizedBox(height: 10),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final discipline in disciplines)
                ActionChip(
                  avatar: Icon(discipline.icon, size: 16, color: discipline.colorFor(Theme.of(context).brightness)),
                  label: Text(discipline.label),
                  onPressed: () => context.push(Routes.discipline(discipline)),
                ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final term in const ['Bac', 'Devoir', 'Interrogation', 'Concours', 'Corrigé'])
                ActionChip(
                  avatar: Icon(Icons.north_west_rounded, size: 15, color: colors.mutedForeground),
                  label: Text(term),
                  onPressed: () => onSearch(term),
                ),
            ],
          ),
        ),
        if (popular.isNotEmpty) ...[
          const SizedBox(height: 28),
          const SectionHeader(title: 'Les plus consultés'),
          for (final document in popular.take(6)) DocumentTile(document: document, stats: stats[document.id]),
        ],
      ],
    );
  }
}
