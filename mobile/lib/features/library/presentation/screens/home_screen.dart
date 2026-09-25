import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/greeting.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/discipline_widgets.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/features/updates/presentation/update_banner.dart';

/// Accueil : un mot selon l'heure, la recherche, les nouveautés, puis les
/// quatre familles de documents, les sujets, les ouvrages et les matières.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final library = ref.watch(libraryProvider);
    final documents = library.value;
    final stats = ref.watch(libraryStatsProvider).value ?? const {};
    final user = ref.watch(currentUserProvider);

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
                          label: 'Se connecter',
                          size: AppButtonSize.small,
                          onPressed: () => context.push(Routes.login),
                        )
                      : AppIconButton(
                          icon: Icons.person_rounded,
                          tooltip: 'Mon compte',
                          onPressed: () => context.go(Routes.account),
                          child: InitialsAvatar(initials: user.initials, size: 34, imageUrl: user.avatarUrl),
                        ),
                ),
              ],
            ),
            const SliverToBoxAdapter(child: UpdateBanner()),
            SliverToBoxAdapter(child: _Hero(firstName: user?.firstName, documents: documents)),
            if (documents != null) ...[
              if (documents.isNotEmpty)
                SliverToBoxAdapter(
                  child: _Shelf(
                    title: 'Nouveautés',
                    subtitle: 'Les derniers documents partagés',
                    documents: documents.take(12).toList(),
                    stats: stats,
                    onMore: () => context.go(Routes.library),
                    top: 20,
                  ),
                ),
              SliverToBoxAdapter(child: _KindShortcuts(documents: documents)),
              ..._content(context, documents, stats),
            ] else if (library.hasError) ...[
              const SliverToBoxAdapter(child: _KindShortcuts(documents: null)),
              SliverFillRemaining(
                hasScrollBody: false,
                child: ErrorView(error: library.error!, onRetry: () => ref.invalidate(libraryProvider)),
              ),
            ] else ...[
              const SliverToBoxAdapter(child: _ShelfSkeleton()),
              const SliverToBoxAdapter(child: _KindShortcuts(documents: null)),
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
        const SliverToBoxAdapter(
          child: EmptyState(
            icon: Icons.auto_stories_outlined,
            title: 'La bibliothèque est encore vide',
            message: 'Les premiers documents partagés apparaîtront ici.',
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
            title: 'Sujets',
            subtitle: 'Devoirs, interrogations, examens, concours et bac',
            documents: exams,
            stats: stats,
            onMore: () => context.go(Routes.libraryOf(DocumentKind.exam)),
          ),
        ),
      if (books.isNotEmpty)
        SliverToBoxAdapter(
          child: _Shelf(
            title: 'Ouvrages',
            subtitle: DocumentKind.book.tagline,
            documents: books,
            stats: stats,
            onMore: () => context.go(Routes.libraryOf(DocumentKind.book)),
          ),
        ),
      if (corrected.isNotEmpty)
        SliverToBoxAdapter(
          child: _Shelf(
            title: 'Exercices corrigés',
            subtitle: 'Pour s’entraîner et vérifier',
            documents: corrected,
            stats: stats,
            onMore: () => context.go(Routes.libraryOf(DocumentKind.exercise)),
          ),
        ),
      if (popular.length >= 3)
        SliverToBoxAdapter(
          child: _Shelf(
            title: 'Les plus consultés',
            subtitle: 'Ce que les autres lisent en ce moment',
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
    this.top = 28,
  });

  final String title;
  final String subtitle;
  final List<LibraryDocument> documents;
  final Map<String, DocumentStats> stats;
  final VoidCallback onMore;
  final double top;

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(top: top),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SectionHeader(title: title, subtitle: subtitle, onAction: onMore),
            DocumentShelf(documents: documents, stats: stats),
          ],
        ),
      );
}

class _Hero extends StatelessWidget {
  const _Hero({required this.firstName, required this.documents});

  final String? firstName;
  final List<LibraryDocument>? documents;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final greeting = greetingFor(DateTime.now(), firstName: firstName);
    final exams = documents?.where((document) => document.isExam).length ?? 0;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(greeting.salutation, style: context.text.labelLarge?.copyWith(color: colors.mutedForeground)),
          const SizedBox(height: 6),
          Text(greeting.message, style: context.text.headlineSmall),
          const SizedBox(height: 16),
          Pressable(
            onTap: () => context.go(Routes.search),
            scale: .97,
            semanticLabel: 'Rechercher un document',
            builder: (context, pressed) => AnimatedContainer(
              duration: Motion.quick,
              padding: const EdgeInsets.fromLTRB(20, 6, 6, 6),
              decoration: BoxDecoration(
                color: colors.surface,
                borderRadius: BorderRadius.circular(999),
                border: Border.all(color: pressed ? colors.primary : colors.border, width: pressed ? 1.4 : 1),
              ),
              child: Row(
                children: [
                  Icon(Icons.search_rounded, color: colors.mutedForeground),
                  const SizedBox(width: 12),
                  Expanded(
                    // Une seule ligne, quelle que soit la taille de texte du téléphone.
                    child: Text(
                      'Rechercher un document…',
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground),
                    ),
                  ),
                  // Pastille d'action : on devine d'un coup d'œil que la barre s'ouvre.
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(color: colors.primary, shape: BoxShape.circle),
                    child: Icon(Icons.arrow_forward_rounded, size: 20, color: Theme.of(context).colorScheme.onPrimary),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          AnimatedSwitcher(
            duration: Motion.slow,
            child: documents == null
                ? const SizedBox(height: 18)
                : Text(
                    [
                      plural(documents!.length, 'document partagé', 'documents partagés'),
                      if (exams > 0) plural(exams, 'sujet', 'sujets'),
                    ].join(' · '),
                    key: const ValueKey('compte'),
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
          ),
        ],
      ),
    );
  }
}

/// Quatre portes d'entrée, en grille : cours, exercices, sujets, ouvrages.
class _KindShortcuts extends StatelessWidget {
  const _KindShortcuts({required this.documents});

  final List<LibraryDocument>? documents;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    const kinds = DocumentKind.values;

    Widget card(DocumentKind kind) {
      final highlighted = kind == DocumentKind.exam;
      final count = documents?.where((document) => document.kind == kind).length;
      return Expanded(
        child: Pressable(
          onTap: () => context.go(Routes.libraryOf(kind)),
          builder: (context, pressed) => AnimatedContainer(
            duration: Motion.quick,
            padding: const EdgeInsets.fromLTRB(16, 16, 12, 14),
            decoration: BoxDecoration(
              color: highlighted ? colors.primarySoft : colors.surface,
              borderRadius: BorderRadius.circular(Radii.xl),
              border: Border.all(
                color: pressed ? colors.primary.withValues(alpha: .5) : (highlighted ? colors.primarySoft : colors.border),
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: highlighted ? colors.primary : colors.card,
                        borderRadius: BorderRadius.circular(14),
                        border: highlighted ? null : Border.all(color: colors.border),
                      ),
                      child: Icon(
                        kind.icon,
                        size: 22,
                        color: highlighted ? Theme.of(context).colorScheme.onPrimary : colors.foreground,
                      ),
                    ),
                    const Spacer(),
                    // La flèche avance d'un cran sous le doigt.
                    AnimatedSlide(
                      duration: Motion.quick,
                      curve: Motion.curve,
                      offset: Offset(pressed ? .25 : 0, 0),
                      child: Icon(Icons.arrow_outward_rounded, size: 18, color: colors.mutedForeground),
                    ),
                  ],
                ),
                const SizedBox(height: 14),
                Text(kind.plural, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleMedium),
                const SizedBox(height: 2),
                AnimatedSwitcher(
                  duration: Motion.medium,
                  child: Text(
                    count == null ? ' ' : plural(count, 'document', 'documents'),
                    key: ValueKey(count),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 24, 20, 0),
      child: Column(
        children: [
          for (var start = 0; start < kinds.length; start += 2) ...[
            if (start > 0) const SizedBox(height: 12),
            Row(
              children: [
                card(kinds[start]),
                const SizedBox(width: 12),
                if (start + 1 < kinds.length) card(kinds[start + 1]) else const Spacer(),
              ],
            ),
          ],
        ],
      ),
    );
  }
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
            title: 'Explorer par matière',
            subtitle: 'Toutes les disciplines, du collège à l’université',
            actionLabel: 'Tout explorer',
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
              label: 'Toutes les matières',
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
              'Vous enseignez, vous étudiez ?',
              style: context.text.labelLarge?.copyWith(color: colors.inkForeground.withValues(alpha: .7)),
            ),
            const SizedBox(height: 6),
            Text(
              'Partagez vos cours, exercices, sujets et ouvrages avec tout le monde.',
              style: AppTheme.serif(fontSize: 21, fontWeight: FontWeight.w600, color: colors.inkForeground, height: 1.25),
            ),
            const SizedBox(height: 18),
            AppButton(
              label: 'Ouvrir le Studio',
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
