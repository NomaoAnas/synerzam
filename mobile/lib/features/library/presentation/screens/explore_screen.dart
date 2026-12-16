import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/discipline_widgets.dart';
import 'package:synerzam/features/library/presentation/widgets/document_list_view.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Explorer : toutes les matières, et les grandes familles de documents.
class ExploreScreen extends ConsumerWidget {
  const ExploreScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final library = ref.watch(libraryProvider);
    final colors = context.colors;

    return Scaffold(
      appBar: AppBar(title: Text(t('Explorer'))),
      body: switch (library) {
        _ when library.hasValue => _body(context, library.requireValue),
        _ when library.hasError =>
          ErrorView(error: library.error!, onRetry: () => ref.invalidate(libraryProvider)),
        _ => SkeletonScope(
            child: GridView.count(
              crossAxisCount: 2,
              padding: const EdgeInsets.all(20),
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 1.25,
              children: List.generate(8, (_) => const Skeleton(radius: Radii.lg)),
            ),
          ),
      },
      backgroundColor: colors.background,
    );
  }

  Widget _body(BuildContext context, List<LibraryDocument> documents) {
    final colors = context.colors;
    final byDiscipline = <Discipline, List<LibraryDocument>>{};
    for (final document in documents) {
      byDiscipline.putIfAbsent(document.discipline, () => []).add(document);
    }
    final ordered = [...Discipline.values]
      ..sort((a, b) => (byDiscipline[b]?.length ?? 0).compareTo(byDiscipline[a]?.length ?? 0));

    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 20),
          child: Text(
            t('Parcourez le fonds par matière, ou par type de document.'),
            style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground),
          ),
        ),
        SectionHeader(title: t('Matières')),
        GridView(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          padding: const EdgeInsets.symmetric(horizontal: 20),
          // Hauteur réglée sur le texte : elle suit la taille choisie sur le téléphone.
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            mainAxisExtent: 80 + 58 * MediaQuery.textScalerOf(context).scale(1),
          ),
          children: [
            for (final (index, discipline) in ordered.indexed)
              FadeSlideIn(
                index: index,
                child: DisciplineTile(
                  discipline: discipline,
                  count: byDiscipline[discipline]?.length ?? 0,
                  detail: byDiscipline[discipline] == null ? t('Aucun document') : kindBreakdown(byDiscipline[discipline]!),
                  onTap: () => context.push(Routes.discipline(discipline)),
                ),
              ),
          ],
        ),
        const SizedBox(height: 32),
        SectionHeader(title: t('Types de documents')),
        for (final kind in DocumentKind.values)
          Pressable(
            onTap: () => context.go(Routes.libraryOf(kind)),
            scale: .98,
            builder: (context, pressed) => AnimatedContainer(
              duration: Motion.quick,
              color: pressed ? colors.surface : Colors.transparent,
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
              child: Row(
                children: [
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(14)),
                    child: Icon(kind.icon, color: colors.foreground),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(kind.plural, style: context.text.titleSmall),
                        Text(kind.tagline, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                      ],
                    ),
                  ),
                  Text(
                    formatCount(documents.where((document) => document.kind == kind).length),
                    style: context.text.labelLarge?.copyWith(color: colors.mutedForeground),
                  ),
                  const SizedBox(width: 6),
                  AnimatedSlide(
                    duration: Motion.quick,
                    offset: Offset(pressed ? .3 : 0, 0),
                    child: Icon(Icons.arrow_forward_rounded, size: 18, color: colors.mutedForeground),
                  ),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

/// Une matière : ses cours, exercices et sujets.
class DisciplineScreen extends ConsumerStatefulWidget {
  const DisciplineScreen({super.key, required this.discipline});

  final Discipline discipline;

  @override
  ConsumerState<DisciplineScreen> createState() => _DisciplineScreenState();
}

class _DisciplineScreenState extends ConsumerState<DisciplineScreen> with SingleTickerProviderStateMixin {
  static const _tabs = <DocumentKind?>[null, DocumentKind.course, DocumentKind.exercise, DocumentKind.exam, DocumentKind.book];
  late final _controller = TabController(length: _tabs.length, vsync: this);

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final discipline = widget.discipline;
    final colors = context.colors;
    final tint = discipline.colorFor(Theme.of(context).brightness);
    final documents =
        ref.watch(libraryProvider).value?.where((document) => document.discipline == discipline).toList();

    return Scaffold(
      body: NestedScrollView(
        headerSliverBuilder: (context, _) => [
          SliverAppBar(
            pinned: true,
            // L'en-tête grandit avec la taille de texte choisie sur le téléphone.
            expandedHeight: 128 + 60 * MediaQuery.textScalerOf(context).scale(1),
            backgroundColor: colors.background,
            flexibleSpace: FlexibleSpaceBar(
              collapseMode: CollapseMode.pin,
              background: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [tint.withValues(alpha: context.isDark ? .22 : .12), colors.background],
                  ),
                ),
                child: SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 56, 20, 60),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Container(
                          width: 54,
                          height: 54,
                          decoration: BoxDecoration(color: tint, borderRadius: BorderRadius.circular(Radii.lg)),
                          child: Icon(discipline.icon, color: Colors.white, size: 28),
                        ),
                        const SizedBox(width: 16),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(
                                discipline.label,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: context.text.headlineMedium,
                              ),
                              if (documents != null)
                                Text(
                                  documents.isEmpty ? t('Aucun document pour l’instant') : kindBreakdown(documents),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                                ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
            bottom: TabBar(
              controller: _controller,
              isScrollable: true,
              padding: const EdgeInsets.symmetric(horizontal: 8),
              tabs: [for (final kind in _tabs) Tab(text: kind?.plural ?? t('Tout'))],
            ),
          ),
        ],
        body: TabBarView(
          controller: _controller,
          children: [
            for (final kind in _tabs)
              DocumentListView(
                scope: (document) => document.discipline == discipline && (kind == null || document.kind == kind),
                noun: kind?.noun ?? ('document', 'documents'),
                showDisciplineFilter: false,
              ),
          ],
        ),
      ),
    );
  }
}
