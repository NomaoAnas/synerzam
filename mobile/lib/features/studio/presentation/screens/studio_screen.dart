import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/brand_loader.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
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
import 'package:synerzam/core/i18n/i18n.dart';

/// Studio : l'espace de travail de l'auteur. Ses documents en cartes,
/// publics ou accessibles avec un code, leur audience, et de quoi en ajouter.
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
        appBar: AppBar(title: Text(t('Studio'))),
        body: !session.hasValue
            ? const BrandLoader()
            : EmptyState(
                icon: Icons.edit_document,
                title: t('Votre espace de travail'),
                message:
                    t('Connectez-vous pour partager vos cours, exercices et sujets.'),
                actionLabel: t('Se connecter'),
                onAction: () => context.push(Routes.login),
              ),
      );
    }

    final documents = ref.watch(myDocumentsProvider);
    final stats = ref.watch(myStatsProvider).value ?? const {};

    return Scaffold(
      floatingActionButton: AppButton(label: t('Ajouter'), icon: Icons.add_rounded, onPressed: _publish),
      body: RefreshIndicator(
        onRefresh: () async {
          // Compteurs relus sur le serveur d'abord : le fournisseur, reconstruit
          // ensuite, les trouve frais dans la copie locale.
          final current = ref.read(myDocumentsProvider).value;
          if (current != null) await ref.read(getStatsProvider).call(current, forceRefresh: true);
          ref.invalidate(myDocumentsProvider);
          await ref.read(myDocumentsProvider.future);
        },
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              floating: true,
              snap: true,
              title: Text(t('Studio')),
              actions: [
                AppIconButton(
                  tooltip: t('Mon profil public'),
                  onPressed: () => context.push(Routes.author(user.id)),
                  icon: Icons.badge_outlined,
                ),
                const SizedBox(width: 12),
              ],
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 16),
                child: Text(
                  t('Publiez vos cours, exercices, sujets et ouvrages.'),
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
            title: t('Aucun document pour l’instant'),
            message: t('Publiez votre premier cours, exercice ou sujet : il rejoindra la bibliothèque.'),
            actionLabel: t('Ajouter un document'),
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

    return [
      SliverPadding(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        // Hauteur fixée par le texte, pas par la largeur : les tuiles suivent
        // la taille de texte du téléphone sans déborder.
        sliver: SliverGrid(
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            mainAxisExtent: 34 + 58 * MediaQuery.textScalerOf(context).scale(1),
          ),
          delegate: SliverChildListDelegate([
            _Metric(icon: Icons.folder_copy_outlined, value: documents.length, label: 'documents'),
            _Metric(icon: Icons.visibility_outlined, value: total((stats) => stats.views), label: t('vues')),
            _Metric(icon: Icons.download_outlined, value: total((stats) => stats.downloads), label: t('téléchargements')),
            _Metric(icon: Icons.favorite_border_rounded, value: total((stats) => stats.likes), label: t('j’aime')),
          ]),
        ),
      ),
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.only(top: 18),
          child: SlidingChoices<DocumentKind?>(
            options: [
              for (final kind in <DocumentKind?>[null, ...DocumentKind.values])
                ChoiceOption(
                  value: kind,
                  label: kind?.plural ?? t('Tous'),
                  count: documents
                      .where((document) => (kind == null || document.kind == kind) && matchesVisibility(document))
                      .length,
                ),
            ],
            selected: _kind,
            onChanged: (kind) => setState(() => _kind = kind),
          ),
        ),
      ),
      SliverToBoxAdapter(
        child: Padding(
          padding: const EdgeInsets.only(top: 8),
          child: SlidingChoices<DocumentVisibility?>(
            options: [
              for (final visibility in <DocumentVisibility?>[null, ...DocumentVisibility.values])
                ChoiceOption(
                  value: visibility,
                  icon: visibility?.icon,
                  label: visibility?.plural ?? t('Toutes diffusions'),
                  count: documents
                      .where((document) =>
                          matchesKind(document) && (visibility == null || document.visibility == visibility))
                      .length,
                ),
            ],
            selected: _visibility,
            onChanged: (visibility) => setState(() => _visibility = visibility),
          ),
        ),
      ),
      if (shown.isEmpty)
        SliverToBoxAdapter(
          child: EmptyState(
                  compact: true,
                  icon: _kind?.icon ?? Icons.inbox_outlined,
                  title: t('Aucun document ne correspond'),
                  actionLabel: t('Ajouter'),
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
      subtitle: t('Vous choisirez ensuite de le publier, ou de le réserver à ceux qui ont le code.'),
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
              // Le chiffre défile jusqu'à sa valeur, comme un compteur.
              TweenAnimationBuilder<double>(
                tween: Tween(end: value.toDouble()),
                duration: Motion.slow,
                curve: Motion.curve,
                builder: (context, animated, _) =>
                    Text(formatCount(animated.round()), style: context.text.titleLarge?.copyWith(height: 1.1)),
              ),
              Text(
                label,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
              ),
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
