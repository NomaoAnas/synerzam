import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/history_providers.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/providers/offline_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/discipline_widgets.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/features/library/presentation/widgets/home_hero.dart';
import 'package:synerzam/features/updates/presentation/update_banner.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Accueil, comme celui du site : la recherche et les quatre familles de
/// documents, puis les nouveautés, les sujets, les ouvrages et les matières.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final library = ref.watch(libraryProvider);
    final documents = library.value;
    final stats = ref.watch(libraryStatsProvider).value ?? const {};
    final user = ref.watch(currentUserProvider);
    final history = ref.watch(readingHistoryProvider);
    final recent = documents == null ? const <LibraryDocument>[] : recentDocuments(documents, history);

    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () => ref.read(libraryProvider.notifier).refresh(),
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              floating: true,
              snap: true,
              titleSpacing: 16,
              title: const SynerZamLogo(size: 30),
              actions: [
                Padding(
                  padding: const EdgeInsets.only(right: 12),
                  child: user == null
                      ? AppButton.ghost(
                          label: t('Se connecter'),
                          size: AppButtonSize.small,
                          onPressed: () => context.push(Routes.login),
                        )
                      : AppIconButton(
                          icon: Icons.person_rounded,
                          tooltip: t('Mon compte'),
                          onPressed: () => context.go(Routes.account),
                          child: InitialsAvatar(initials: user.initials, size: 34, imageUrl: user.avatarUrl),
                        ),
                ),
              ],
            ),
            const SliverToBoxAdapter(child: UpdateBanner()),
            SliverToBoxAdapter(child: HomeHero(documents: documents)),
            if (documents != null) ...[
              // Ce que l'on a ouvert récemment : le premier rayon, pour reprendre là où l'on s'était arrêté.
              if (recent.isNotEmpty)
                SliverToBoxAdapter(
                  child: _Shelf(
                    title: t('Reprendre la lecture'),
                    subtitle: t('Vos derniers documents ouverts'),
                    documents: recent,
                    stats: stats,
                    actionLabel: t('Effacer'),
                    onMore: () => ref.read(readingHistoryProvider.notifier).clear(),
                    top: 20,
                  ),
                ),
              if (documents.isNotEmpty)
                SliverToBoxAdapter(
                  child: _Shelf(
                    title: t('Nouveautés'),
                    subtitle: t('Les derniers documents partagés'),
                    documents: documents.take(12).toList(),
                    stats: stats,
                    onMore: () => context.go(Routes.library),
                    top: 20,
                  ),
                ),
              ..._content(context, documents, stats),
            ] else if (library.hasError) ...[
              SliverFillRemaining(
                hasScrollBody: false,
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    ErrorView(error: library.error!, onRetry: () => ref.invalidate(libraryProvider)),
                    // Sans connexion, les documents enregistrés restent lisibles.
                    if (ref.watch(offlineProvider).saved.isNotEmpty)
                      AppButton(
                        label: t('Mes documents hors ligne'),
                        icon: Icons.download_for_offline_outlined,
                        onPressed: () => context.push(Routes.offline),
                      ),
                    const SizedBox(height: 24),
                  ],
                ),
              ),
            ] else ...[
              const SliverToBoxAdapter(child: _ShelfSkeleton()),
            ],
            const SliverToBoxAdapter(child: SizedBox(height: 32)),
          ],
        ),
      ),
    );
  }

  List<Widget> _content(BuildContext context, List<LibraryDocument> documents, Map<String, DocumentStats> stats) {
    if (documents.isEmpty) {
      return [
        SliverToBoxAdapter(
          child: EmptyState(
            icon: Icons.auto_stories_outlined,
            title: t('La bibliothèque est encore vide'),
            message: t('Les premiers documents partagés apparaîtront ici.'),
          ),
        ),
      ];
    }

    final exams = documents.where((document) => document.isExam).take(12).toList();
    final books = documents.where((document) => document.isBook).take(12).toList();
    final corrected =
        documents.where((document) => document.kind == DocumentKind.exercise && document.hasCorrection).take(12).toList();
    final popular = [...documents.where((document) => (stats[document.id]?.views ?? 0) > 0)]
      ..sort((a, b) => (stats[b.id]?.views ?? 0).compareTo(stats[a.id]?.views ?? 0));

    return [
      if (exams.isNotEmpty)
        SliverToBoxAdapter(
          child: _Shelf(
            title: t('Sujets'),
            subtitle: t('Devoirs, interrogations, examens, concours et bac'),
            documents: exams,
            stats: stats,
            onMore: () => context.go(Routes.libraryOf(DocumentKind.exam)),
          ),
        ),
      if (books.isNotEmpty)
        SliverToBoxAdapter(
          child: _Shelf(
            title: t('Ouvrages'),
            subtitle: DocumentKind.book.tagline,
            documents: books,
            stats: stats,
            onMore: () => context.go(Routes.libraryOf(DocumentKind.book)),
          ),
        ),
      if (corrected.isNotEmpty)
        SliverToBoxAdapter(
          child: _Shelf(
            title: t('Exercices corrigés'),
            subtitle: t('Pour s’entraîner et vérifier'),
            documents: corrected,
            stats: stats,
            onMore: () => context.go(Routes.libraryOf(DocumentKind.exercise)),
          ),
        ),
      if (popular.length >= 3)
        SliverToBoxAdapter(
          child: _Shelf(
            title: t('Les plus consultés'),
            subtitle: t('Ce que les autres lisent en ce moment'),
            documents: popular.take(12).toList(),
            stats: stats,
            onMore: () => context.go(Routes.library),
          ),
        ),
      SliverToBoxAdapter(child: _Disciplines(documents: documents)),
      const SliverToBoxAdapter(child: _StudioInvitation()),
    ];
  }
}

/// Un rayon : titre, lien « Tout voir », documents à faire défiler.
class _Shelf extends StatelessWidget {
  const _Shelf({
    required this.title,
    required this.subtitle,
    required this.documents,
    required this.stats,
    required this.onMore,
    this.actionLabel,
    this.top = 28,
  });

  final String title;
  final String subtitle;
  final List<LibraryDocument> documents;
  final Map<String, DocumentStats> stats;
  final VoidCallback onMore;
  final String? actionLabel;
  final double top;

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(top: top),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SectionHeader(title: title, subtitle: subtitle, actionLabel: actionLabel, onAction: onMore),
            DocumentShelf(documents: documents, stats: stats),
          ],
        ),
      );
}

/// Neuf matières à l'accueil ; toutes les autres dans Explorer.
class _Disciplines extends StatelessWidget {
  const _Disciplines({required this.documents});

  final List<LibraryDocument> documents;

  @override
  Widget build(BuildContext context) {
    final counts = <Discipline, int>{};
    for (final document in documents) {
      counts[document.discipline] = (counts[document.discipline] ?? 0) + 1;
    }
    final shown = [...Discipline.values]..sort((a, b) => (counts[b] ?? 0).compareTo(counts[a] ?? 0));

    return Padding(
      padding: const EdgeInsets.only(top: 32),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SectionHeader(
            title: t('Explorer par matière'),
            subtitle: t('Toutes les disciplines, du collège à l’université'),
            actionLabel: t('Tout explorer'),
            onAction: () => context.push(Routes.explore),
          ),
          GridView(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            padding: const EdgeInsets.symmetric(horizontal: 20),
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              mainAxisExtent: 66 + 50 * MediaQuery.textScalerOf(context).scale(1),
            ),
            children: [
              for (final discipline in shown.take(9))
                DisciplineTile(
                  discipline: discipline,
                  count: counts[discipline] ?? 0,
                  onTap: () => context.push(Routes.discipline(discipline)),
                ),
            ],
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
            child: AppButton.secondary(
              label: t('Toutes les matières'),
              icon: Icons.grid_view_rounded,
              trailingIcon: Icons.arrow_forward_rounded,
              expand: true,
              onPressed: () => context.push(Routes.explore),
            ),
          ),
        ],
      ),
    );
  }
}

class _StudioInvitation extends StatelessWidget {
  const _StudioInvitation();

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 32, 20, 0),
      child: Container(
        padding: const EdgeInsets.all(22),
        decoration: BoxDecoration(color: colors.ink, borderRadius: BorderRadius.circular(Radii.xl)),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              t('Vous enseignez, vous étudiez ?'),
              style: context.text.labelLarge?.copyWith(color: colors.inkForeground.withValues(alpha: .7)),
            ),
            const SizedBox(height: 6),
            Text(
              t('Partagez vos cours, exercices, sujets et ouvrages avec tout le monde.'),
              style: AppTheme.display(fontSize: 21, fontWeight: FontWeight.w700, color: colors.inkForeground, height: 1.25),
            ),
            const SizedBox(height: 18),
            AppButton(
              label: t('Ouvrir le Studio'),
              variant: AppButtonVariant.inverse,
              size: AppButtonSize.medium,
              icon: Icons.edit_document,
              trailingIcon: Icons.arrow_forward_rounded,
              onPressed: () => context.go(Routes.studio),
            ),
          ],
        ),
      ),
    );
  }
}

/// En attendant le fonds : la place du rayon des nouveautés.
class _ShelfSkeleton extends StatelessWidget {
  const _ShelfSkeleton();

  @override
  Widget build(BuildContext context) => const SkeletonScope(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(height: 24),
            Padding(padding: EdgeInsets.symmetric(horizontal: 20), child: Skeleton.line(width: 140, height: 16)),
            SizedBox(height: 16),
            DocumentShelfSkeleton(),
          ],
        ),
      );
}
