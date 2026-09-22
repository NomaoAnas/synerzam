import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/brand_loader.dart';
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
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/studio/presentation/providers/studio_providers.dart';
import 'package:synerzam/features/studio/presentation/widgets/studio_document_card.dart';

/// Studio : l'espace de travail de l'auteur. Ses documents en cartes — publics,
/// privés ou rangés dans sa bibliothèque personnelle —, leur audience, et de
/// quoi en ajouter.
class StudioScreen extends ConsumerStatefulWidget {
  const StudioScreen({super.key, this.requestedVisibility});

  /// Filtre demandé par un lien.
  final DocumentVisibility? requestedVisibility;

  @override
  ConsumerState<StudioScreen> createState() => _StudioScreenState();
}

class _StudioScreenState extends ConsumerState<StudioScreen> {
  DocumentKind? _kind;
  late DocumentVisibility? _visibility = widget.requestedVisibility;

  @override
  void didUpdateWidget(StudioScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    final requested = widget.requestedVisibility;
    if (requested != null && requested != oldWidget.requestedVisibility) _visibility = requested;
  }

  @override
  Widget build(BuildContext context) {
    final session = ref.watch(sessionProvider);
    final user = ref.watch(currentUserProvider);

    if (user == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Studio')),
        body: !session.hasValue
            ? const BrandLoader()
            : EmptyState(
                icon: Icons.edit_document,
                title: 'Votre espace de travail',
                message:
                    'Connectez-vous pour partager vos cours, exercices et sujets, ou les ranger dans votre bibliothèque personnelle.',
                actionLabel: 'Se connecter',
                onAction: () => context.push(Routes.login),
              ),
      );
    }

    final documents = ref.watch(myDocumentsProvider);
    final stats = ref.watch(myStatsProvider).value ?? const {};

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _publish,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Ajouter'),
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(myDocumentsProvider);
          await ref.read(myDocumentsProvider.future);
        },
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              floating: true,
              snap: true,
              title: const Text('Studio'),
              actions: [
                IconButton(
                  tooltip: 'Mon profil public',
                  onPressed: () => context.push(Routes.author(user.id)),
                  icon: const Icon(Icons.badge_outlined),
                ),
                const SizedBox(width: 8),
              ],
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
                child: Text(
                  'Publiez vos documents, ou rangez-les dans votre bibliothèque personnelle.',
                  style: context.text.bodyLarge?.copyWith(color: context.colors.mutedForeground),
                ),
              ),
            ),
            if (documents.hasValue)
              ..._content(documents.requireValue, stats)
            else if (documents.hasError)
              SliverFillRemaining(
                hasScrollBody: false,
                child: ErrorView(error: documents.error!, onRetry: () => ref.invalidate(myDocumentsProvider)),
              )
            else
              const SliverToBoxAdapter(child: _StudioSkeleton()),
            const SliverToBoxAdapter(child: SizedBox(height: 96)),
          ],
        ),
      ),
    );
  }

  List<Widget> _content(List<LibraryDocument> documents, Map<String, DocumentStats> stats) {
    if (documents.isEmpty) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyState(
            icon: Icons.post_add_rounded,
            title: 'Aucun document pour l’instant',
            message: 'Publiez votre premier cours, exercice ou sujet, ou gardez-le pour vous dans votre bibliothèque personnelle.',
            actionLabel: 'Ajouter un document',
            onAction: _publish,
          ),
        ),
      ];
    }

    int total(int Function(DocumentStats stats) pick) =>
        documents.fold(0, (sum, document) => sum + pick(stats[document.id] ?? DocumentStats.empty));
    bool matchesKind(LibraryDocument document) => _kind == null || document.kind == _kind;
    bool matchesVisibility(LibraryDocument document) => _visibility == null || document.visibility == _visibility;
    final shown = documents.where((document) => matchesKind(document) && matchesVisibility(document)).toList();

    Widget chipsRow(List<Widget> chips, {EdgeInsets padding = const EdgeInsets.fromLTRB(20, 18, 20, 2)}) => SizedBox(
          height: padding.top + 40,
          child: ListView(scrollDirection: Axis.horizontal, padding: padding, children: chips),
        );

    return [
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
          child: _PersonalLibraryLink(count: documents.where((document) => document.isPersonal).length),
        ),
      ),
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        sliver: SliverGrid.count(
          crossAxisCount: 2,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 1.9,
          children: [
            _Metric(icon: Icons.folder_copy_outlined, value: documents.length, label: 'documents'),
            _Metric(icon: Icons.visibility_outlined, value: total((stats) => stats.views), label: 'vues'),
            _Metric(icon: Icons.download_outlined, value: total((stats) => stats.downloads), label: 'téléchargements'),
            _Metric(icon: Icons.favorite_border_rounded, value: total((stats) => stats.likes), label: 'j’aime'),
          ],
        ),
      ),
      SliverToBoxAdapter(
        child: chipsRow([
          for (final kind in <DocumentKind?>[null, ...DocumentKind.values])
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                label: Text(
                  '${kind?.plural ?? 'Tous'} · ${documents.where((document) => (kind == null || document.kind == kind) && matchesVisibility(document)).length}',
                ),
                selected: _kind == kind,
                onSelected: (_) => setState(() => _kind = kind),
              ),
            ),
        ]),
      ),
      SliverToBoxAdapter(
        child: chipsRow(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 2),
          [
            for (final visibility in <DocumentVisibility?>[null, ...DocumentVisibility.values])
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  avatar: visibility == null ? null : Icon(visibility.icon, size: 16),
                  label: Text(
                    '${visibility?.plural ?? 'Toutes diffusions'} · ${documents.where((document) => matchesKind(document) && (visibility == null || document.visibility == visibility)).length}',
                  ),
                  selected: _visibility == visibility,
                  onSelected: (_) => setState(() => _visibility = visibility),
                ),
              ),
          ],
        ),
      ),
      if (shown.isEmpty)
        SliverToBoxAdapter(
          child: _visibility == DocumentVisibility.personal
              ? EmptyState(
                  compact: true,
                  icon: Icons.lock_person_outlined,
                  title: 'Votre bibliothèque personnelle est vide',
                  message: 'Rangez-y vos documents : vous seul pouvez les voir, et vous pourrez les publier plus tard.',
                  actionLabel: 'Ajouter un document',
                  onAction: _publish,
                )
              : EmptyState(
                  compact: true,
                  icon: _kind?.icon ?? Icons.inbox_outlined,
                  title: 'Aucun document ne correspond',
                  actionLabel: 'Ajouter',
                  onAction: _kind == null ? _publish : () => _openPublish(_kind!),
                ),
        )
      else
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 10, 20, 0),
          sliver: SliverGrid.builder(
            itemCount: shown.length,
            gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 2,
              mainAxisSpacing: 14,
              crossAxisSpacing: 14,
              mainAxisExtent: studioCardExtent(context),
            ),
            itemBuilder: (context, index) => FadeSlideIn(
              index: index,
              child: StudioDocumentCard(document: shown[index], stats: stats[shown[index].id]),
            ),
          ),
        ),
    ];
  }

  Future<void> _publish() async {
    final kind = await pickDocumentKind(
      context,
      subtitle: 'Vous choisirez ensuite de le publier ou de le garder pour vous.',
    );
    if (kind != null && mounted) await _openPublish(kind);
  }

  Future<void> _openPublish(DocumentKind kind) async {
    final published = await context.push<bool>(Routes.publishOf(kind));
    if (published == true) {
      ref.invalidate(myDocumentsProvider);
      ref.invalidate(libraryProvider);
    }
  }
}

/// Porte d'entrée vers « Ma bibliothèque personnelle ».
class _PersonalLibraryLink extends StatelessWidget {
  const _PersonalLibraryLink({required this.count});

  final int count;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Material(
      color: colors.primarySoft,
      borderRadius: BorderRadius.circular(Radii.lg),
      child: InkWell(
        borderRadius: BorderRadius.circular(Radii.lg),
        onTap: () => context.push(Routes.personalLibrary),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 10, 14),
          child: Row(
            children: [
              Icon(Icons.lock_person_outlined, color: colors.primaryStrong),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('Ma bibliothèque personnelle', style: context.text.titleSmall),
                    Text(
                      count == 0
                          ? 'Vos documents, visibles par vous seul'
                          : '${plural(count, 'document', 'documents')}, visibles par vous seul',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: colors.primaryStrong),
            ],
          ),
        ),
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric({required this.icon, required this.value, required this.label});

  final IconData icon;
  final int value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Panel(
      color: colors.surface,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Icon(icon, size: 18, color: colors.mutedForeground),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(formatCount(value), style: context.text.titleLarge?.copyWith(height: 1.1)),
              Text(label, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
            ],
          ),
        ],
      ),
    );
  }
}

class _StudioSkeleton extends StatelessWidget {
  const _StudioSkeleton();

  @override
  Widget build(BuildContext context) => SkeletonScope(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: Column(
            children: [
              const Row(
                children: [
                  Expanded(child: Skeleton(height: 76, radius: Radii.lg)),
                  SizedBox(width: 12),
                  Expanded(child: Skeleton(height: 76, radius: Radii.lg)),
                ],
              ),
              const SizedBox(height: 12),
              const Row(
                children: [
                  Expanded(child: Skeleton(height: 76, radius: Radii.lg)),
                  SizedBox(width: 12),
                  Expanded(child: Skeleton(height: 76, radius: Radii.lg)),
                ],
              ),
              const SizedBox(height: 24),
              Row(
                children: [
                  for (var index = 0; index < 2; index++) ...[
                    if (index > 0) const SizedBox(width: 14),
                    const Expanded(child: Skeleton(height: 280, radius: Radii.lg)),
                  ],
                ],
              ),
            ],
          ),
        ),
      );
}
