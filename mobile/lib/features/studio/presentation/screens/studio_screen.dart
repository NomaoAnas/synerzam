import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';
import 'package:synerzam/features/studio/presentation/providers/studio_providers.dart';

/// Studio : l'espace de travail de l'auteur. Ses documents en cartes — publics,
/// privés ou rangés dans sa bibliothèque personnelle —, leur audience, et de
/// quoi en ajouter.
class StudioScreen extends ConsumerStatefulWidget {
  const StudioScreen({super.key, this.requestedVisibility});

  /// Filtre demandé par un lien, comme « Ma bibliothèque personnelle ».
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
            ? const Center(child: CircularProgressIndicator())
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
    final width = MediaQuery.sizeOf(context).width;
    final cardWidth = (width - 40 - 14) / 2;

    Widget chipsRow(List<Widget> chips, {EdgeInsets padding = const EdgeInsets.fromLTRB(20, 18, 20, 2)}) => SizedBox(
          height: padding.top + 40,
          child: ListView(scrollDirection: Axis.horizontal, padding: padding, children: chips),
        );

    return [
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
              // Page + marges et ligne d'actions (fixes) + titre et date, qui
              // grandissent avec la taille de texte choisie sur le téléphone.
              mainAxisExtent: (cardWidth - 20) / DocumentThumb.aspectRatio +
                  80 +
                  60 * MediaQuery.textScalerOf(context).scale(1),
            ),
            itemBuilder: (context, index) => FadeSlideIn(
              index: index,
              child: _StudioCard(document: shown[index], stats: stats[shown[index].id]),
            ),
          ),
        ),
    ];
  }

  Future<void> _publish() async {
    final kind = await showModalBottomSheet<DocumentKind>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 4),
              child: Text('Que souhaitez-vous ajouter ?', style: context.text.titleLarge),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(
                'Vous choisirez ensuite de le publier ou de le garder pour vous.',
                style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground),
              ),
            ),
            for (final kind in DocumentKind.values)
              ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 4),
                leading: Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(color: context.colors.primarySoft, borderRadius: BorderRadius.circular(Radii.md)),
                  child: Icon(kind.icon, color: context.colors.primaryStrong),
                ),
                title: Text(switch (kind) {
                  DocumentKind.course => 'Un cours',
                  DocumentKind.exercise => 'Un exercice',
                  DocumentKind.exam => 'Un sujet',
                  DocumentKind.book => 'Un ouvrage',
                }),
                subtitle: Text(kind.tagline),
                onTap: () => Navigator.pop(context, kind),
              ),
            const SizedBox(height: 12),
          ],
        ),
      ),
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
              Text(formatCount(value), style: context.text.titleLarge?.copyWith(height: 1.1)),
              Text(label, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
            ],
          ),
        ],
      ),
    );
  }
}

enum _CardAction { open, edit, copyCode, delete }

class _StudioCard extends ConsumerWidget {
  const _StudioCard({required this.document, required this.stats});

  final LibraryDocument document;
  final DocumentStats? stats;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;
    final muted = context.text.bodySmall?.copyWith(color: colors.mutedForeground);
    final (tagColor, tagBackground) = switch (document.visibility) {
      DocumentVisibility.public => (colors.success, colors.paper),
      DocumentVisibility.private => (colors.inkForeground, colors.ink),
      DocumentVisibility.personal => (colors.primaryStrong, colors.primarySoft),
    };

    Future<void> onAction(_CardAction action) async {
      switch (action) {
        case _CardAction.open:
          context.push(Routes.document(document));
        case _CardAction.edit:
          context.push(Routes.edit(document));
        case _CardAction.copyCode:
          await Clipboard.setData(ClipboardData(text: document.invitationCode ?? ''));
          if (context.mounted) showMessage(context, 'Code d’accès copié');
        case _CardAction.delete:
          final confirmed = await confirmAction(
            context,
            title: 'Supprimer ce document ?',
            message: '« ${document.title} » sera retiré de SynerZam${document.supportsCorrection ? ', avec sa correction' : ''}. Cette action est définitive.',
            confirmLabel: 'Supprimer',
            destructive: true,
          );
          if (!confirmed) return;
          try {
            await ref.read(deleteDocumentProvider).call(document);
            ref.invalidate(myDocumentsProvider);
            ref.invalidate(libraryProvider);
            if (context.mounted) showMessage(context, 'Document supprimé');
          } catch (error) {
            if (context.mounted) showError(context, error);
          }
      }
    }

    return Card(
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => context.push(Routes.document(document)),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(10, 10, 4, 6),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Stack(
                  children: [
                    DocumentThumb(document: document, showBadges: false),
                    Positioned(
                      top: 6,
                      left: 6,
                      child: Tag(
                        label: document.visibility.label,
                        icon: document.visibility.icon,
                        color: tagColor,
                        background: tagBackground,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 10),
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: Text(document.title, maxLines: 2, overflow: TextOverflow.ellipsis, style: context.text.titleSmall),
              ),
              const SizedBox(height: 2),
              Text(
                '${document.exam?.label() ?? document.book?.type.short ?? document.kind.label} · ${formatRelativeDate(document.publishedAt)}',
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: muted,
              ),
              const Spacer(),
              Row(
                children: [
                  if (document.isPersonal)
                    Expanded(child: Text('Visible par vous seul', maxLines: 1, overflow: TextOverflow.ellipsis, style: muted))
                  else ...[
                    Icon(Icons.visibility_outlined, size: 14, color: colors.mutedForeground),
                    const SizedBox(width: 3),
                    Text(formatCount(stats?.views ?? 0), style: muted),
                    const SizedBox(width: 10),
                    Icon(Icons.download_outlined, size: 14, color: colors.mutedForeground),
                    const SizedBox(width: 3),
                    Text(formatCount(stats?.downloads ?? 0), style: muted),
                    const Spacer(),
                  ],
                  PopupMenuButton<_CardAction>(
                    tooltip: 'Actions',
                    icon: Icon(Icons.more_horiz_rounded, color: colors.mutedForeground),
                    onSelected: onAction,
                    itemBuilder: (context) => [
                      const PopupMenuItem(value: _CardAction.open, child: Text('Voir la fiche')),
                      const PopupMenuItem(value: _CardAction.edit, child: Text('Modifier ou changer la diffusion')),
                      if (document.isPrivate && document.invitationCode != null)
                        const PopupMenuItem(value: _CardAction.copyCode, child: Text('Copier le code d’accès')),
                      PopupMenuItem(
                        value: _CardAction.delete,
                        child: Text('Supprimer', style: TextStyle(color: context.colors.destructive)),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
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
