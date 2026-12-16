import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/history_providers.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/core/i18n/i18n.dart';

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

  /// Terme réellement cherché : il suit la saisie avec un court délai, pour ne
  /// pas refiltrer tout le fonds à chaque lettre.
  late String _term = _controller.text.trim();
  Timer? _debounce;

  static const _delay = Duration(milliseconds: 250);

  @override
  void initState() {
    super.initState();
    _controller.addListener(_onTyped);
  }

  void _onTyped() {
    final next = _controller.text.trim();
    if (next == _term) return;
    _debounce?.cancel();
    // Effacer agit tout de suite ; taper attend une courte pause.
    if (next.isEmpty) {
      setState(() => _term = '');
    } else {
      _debounce = Timer(_delay, () {
        if (mounted) setState(() => _term = _controller.text.trim());
      });
    }
  }

  @override
  void didUpdateWidget(SearchScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    final query = widget.requestedQuery;
    if (query != null && query != oldWidget.requestedQuery) _controller.text = query;
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _controller.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _remember() => ref.read(searchHistoryProvider.notifier).record(_controller.text);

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
                  onSubmitted: (_) => _remember(),
                  decoration: InputDecoration(
                    hintText: t('Un cours, un sujet, un auteur…'),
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
                        : Padding(
                            padding: const EdgeInsets.only(right: 4),
                            child: AppIconButton(
                              icon: Icons.close_rounded,
                              tooltip: t('Effacer'),
                              size: 38,
                              onPressed: () {
                                _controller.clear();
                                _focus.requestFocus();
                              },
                            ),
                          ),
                  ),
                ),
              ),
            ),
            Expanded(
              child: Builder(
                builder: (context) {
                  if (!library.hasValue) {
                    return library.hasError
                        ? ErrorView(error: library.error!, onRetry: () => ref.invalidate(libraryProvider))
                        : const DocumentListSkeleton();
                  }
                  final documents = library.requireValue;
                  final term = _term;
                  if (term.isEmpty) return _Suggestions(documents: documents, stats: stats, onSearch: _search);

                  final matches = DocumentQuery(search: term).apply(documents, stats);
                  final results = _kind == null ? matches : matches.where((document) => document.kind == _kind).toList();

                  return CustomScrollView(
                    keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                    slivers: [
                      SliverToBoxAdapter(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: SlidingChoices<DocumentKind?>(
                            options: [
                              for (final kind in <DocumentKind?>[null, ...DocumentKind.values])
                                ChoiceOption(
                                  value: kind,
                                  label: kind?.plural ?? t('Tout'),
                                  count: matches.where((document) => kind == null || document.kind == kind).length,
                                ),
                            ],
                            selected: _kind,
                            onChanged: (kind) => setState(() => _kind = kind),
                          ),
                        ),
                      ),
                      if (results.isEmpty)
                        SliverFillRemaining(
                          hasScrollBody: false,
                          child: EmptyState(
                            icon: Icons.search_off_rounded,
                            title: t('Aucun résultat pour « {0} »', [term]),
                            message: t('Vérifiez l’orthographe ou essayez un mot plus général.'),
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
                          itemBuilder: (context, index) => DocumentTile(
                            document: results[index],
                            stats: stats[results[index].id],
                            // Ouvrir un résultat retient la recherche qui y a mené.
                            onTap: () {
                              _remember();
                              context.push(Routes.document(results[index]));
                            },
                          ),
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

  /// Une suggestion touchée : la recherche part tout de suite, sans délai.
  void _search(String term) {
    _debounce?.cancel();
    _controller.text = term;
    _controller.selection = TextSelection.collapsed(offset: term.length);
    _focus.unfocus();
    setState(() => _term = term);
    _remember();
  }
}

/// Avant de taper : des matières et les documents les plus lus.
class _Suggestions extends ConsumerWidget {
  const _Suggestions({required this.documents, required this.stats, required this.onSearch});

  final List<LibraryDocument> documents;
  final Map<String, DocumentStats> stats;
  final ValueChanged<String> onSearch;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;
    final recentSearches = ref.watch(searchHistoryProvider);
    final popular = [...documents]
      ..sort((a, b) => (stats[b.id]?.views ?? 0).compareTo(stats[a.id]?.views ?? 0));
    final disciplines = Discipline.values.where((value) => documents.any((document) => document.discipline == value));

    return ListView(
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: const EdgeInsets.only(top: 12, bottom: 24),
      children: [
        // Recherches récentes : on retrouve d'un geste ce qu'on cherchait hier.
        if (recentSearches.isNotEmpty) ...[
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 0, 8, 0),
            child: Row(
              children: [
                Expanded(
                  child: Text(
                    t('RECHERCHES RÉCENTES'),
                    style: context.text.labelSmall?.copyWith(color: colors.mutedForeground),
                  ),
                ),
                AppButton.ghost(
                  label: t('Effacer'),
                  size: AppButtonSize.small,
                  onPressed: () => ref.read(searchHistoryProvider.notifier).clear(),
                ),
              ],
            ),
          ),
          for (final term in recentSearches)
            _RecentSearchRow(
              term: term,
              onTap: () => onSearch(term),
              onRemove: () => ref.read(searchHistoryProvider.notifier).remove(term),
            ),
          const SizedBox(height: 20),
        ],
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Text(t('MATIÈRES'), style: context.text.labelSmall?.copyWith(color: colors.mutedForeground)),
        ),
        const SizedBox(height: 10),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final discipline in disciplines)
                ToggleChip(
                  icon: discipline.icon,
                  iconColor: discipline.colorFor(Theme.of(context).brightness),
                  label: discipline.label,
                  selected: false,
                  onTap: () => context.push(Routes.discipline(discipline)),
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
              for (final term in ['Bac', t('Devoir'), t('Interrogation'), t('Concours'), t('Corrigé')])
                ToggleChip(
                  icon: Icons.north_west_rounded,
                  label: term,
                  selected: false,
                  onTap: () => onSearch(term),
                ),
            ],
          ),
        ),
        if (popular.isNotEmpty) ...[
          const SizedBox(height: 28),
          SectionHeader(title: t('Les plus consultés')),
          for (final document in popular.take(6)) DocumentTile(document: document, stats: stats[document.id]),
        ],
      ],
    );
  }
}

/// Une recherche récente : la relancer d'un toucher, ou l'oublier.
class _RecentSearchRow extends StatelessWidget {
  const _RecentSearchRow({required this.term, required this.onTap, required this.onRemove});

  final String term;
  final VoidCallback onTap;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Pressable(
      onTap: onTap,
      scale: .98,
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        color: pressed ? colors.surface : Colors.transparent,
        padding: const EdgeInsets.fromLTRB(20, 4, 8, 4),
        child: Row(
          children: [
            Icon(Icons.history_rounded, size: 20, color: colors.mutedForeground),
            const SizedBox(width: 14),
            Expanded(
              child: Text(term, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.bodyLarge),
            ),
            AppIconButton(icon: Icons.close_rounded, tooltip: t('Oublier « {0} »', [term]), size: 38, onPressed: onRemove),
          ],
        ),
      ),
    );
  }
}