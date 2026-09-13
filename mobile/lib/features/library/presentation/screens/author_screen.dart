import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/core/utils/text.dart';
import 'package:synerzam/features/auth/presentation/labels.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';

/// Profil public d'un auteur et ses documents.
class AuthorScreen extends ConsumerStatefulWidget {
  const AuthorScreen({super.key, required this.authorId});

  final String authorId;

  @override
  ConsumerState<AuthorScreen> createState() => _AuthorScreenState();
}

class _AuthorScreenState extends ConsumerState<AuthorScreen> {
  DocumentKind? _kind;

  @override
  Widget build(BuildContext context) {
    final profile = ref.watch(authorProfileProvider(widget.authorId)).value;
    final documentsAsync = ref.watch(authorDocumentsProvider(widget.authorId));
    final stats = ref.watch(libraryStatsProvider).value ?? const {};
    final colors = context.colors;
    final documents = documentsAsync.value ?? const <LibraryDocument>[];
    final name = profile?.fullName ?? documents.firstOrNull?.author.name ?? 'Membre';
    final shown = _kind == null ? documents : documents.where((document) => document.kind == _kind).toList();

    return Scaffold(
      appBar: AppBar(),
      body: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  InitialsAvatar(initials: initialsOf(name), size: 72, imageUrl: profile?.avatarUrl),
                  const SizedBox(height: 16),
                  Text(name, style: context.text.headlineMedium),
                  const SizedBox(height: 4),
                  Text(
                    [
                      if (profile != null) profile.role.label,
                      if (profile != null && profile.studyLevel.isNotEmpty) studyLevelLabel(profile.studyLevel),
                      if (profile?.createdAt != null) 'membre depuis ${formatRelativeDate(profile!.createdAt!)}',
                    ].join(' · '),
                    style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground),
                  ),
                  if (documentsAsync.hasValue) ...[
                    const SizedBox(height: 20),
                    Panel(
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      child: Row(
                        children: [
                          _Count(value: documents.length, label: 'documents'),
                          for (final kind in DocumentKind.values)
                            _Count(
                              value: documents.where((document) => document.kind == kind).length,
                              label: kind.plural.toLowerCase(),
                            ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (documentsAsync.hasError)
            SliverFillRemaining(
              hasScrollBody: false,
              child: ErrorView(
                error: documentsAsync.error!,
                onRetry: () => ref.invalidate(authorDocumentsProvider(widget.authorId)),
              ),
            )
          else if (!documentsAsync.hasValue)
            const SliverToBoxAdapter(child: DocumentListSkeleton(count: 4))
          else if (documents.isEmpty)
            const SliverFillRemaining(
              hasScrollBody: false,
              child: EmptyState(
                icon: Icons.inventory_2_outlined,
                title: 'Aucun document public',
                message: 'Cet auteur n’a encore rien partagé publiquement.',
              ),
            )
          else ...[
            SliverToBoxAdapter(
              child: SizedBox(
                height: 54,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  padding: const EdgeInsets.fromLTRB(20, 10, 20, 6),
                  children: [
                    for (final kind in <DocumentKind?>[null, ...DocumentKind.values])
                      if (kind == null || documents.any((document) => document.kind == kind))
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(kind?.plural ?? 'Tout'),
                            selected: _kind == kind,
                            onSelected: (_) => setState(() => _kind = kind),
                          ),
                        ),
                  ],
                ),
              ),
            ),
            SliverList.separated(
              itemCount: shown.length,
              separatorBuilder: (_, _) => const Divider(indent: 104, endIndent: 20),
              itemBuilder: (context, index) =>
                  DocumentTile(document: shown[index], stats: stats[shown[index].id], showAuthor: false),
            ),
            const SliverToBoxAdapter(child: SizedBox(height: 32)),
          ],
        ],
      ),
    );
  }
}

class _Count extends StatelessWidget {
  const _Count({required this.value, required this.label});

  final int value;
  final String label;

  @override
  Widget build(BuildContext context) => Expanded(
        child: Column(
          children: [
            Text(formatCount(value), style: context.text.titleLarge),
            Text(label, style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground)),
          ],
        ),
      );
}
