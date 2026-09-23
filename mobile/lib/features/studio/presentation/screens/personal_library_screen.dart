import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/brand_loader.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/membership/presentation/membership_providers.dart';
import 'package:synerzam/features/membership/presentation/membership_screen.dart';
import 'package:synerzam/features/studio/presentation/providers/studio_providers.dart';
import 'package:synerzam/features/studio/presentation/widgets/studio_document_card.dart';

/// Ma bibliothèque personnelle : les documents que l'auteur garde pour lui.
///
/// Ils ne paraissent nulle part ailleurs. Il peut les lire, les ranger par
/// famille, les modifier, et les publier le jour où il le souhaite.
class PersonalLibraryScreen extends ConsumerStatefulWidget {
  const PersonalLibraryScreen({super.key});

  @override
  ConsumerState<PersonalLibraryScreen> createState() => _PersonalLibraryScreenState();
}

class _PersonalLibraryScreenState extends ConsumerState<PersonalLibraryScreen> {
  DocumentKind? _kind;

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(currentUserProvider);

    if (user == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Ma bibliothèque')),
        body: EmptyState(
          icon: Icons.lock_person_outlined,
          title: 'Votre bibliothèque personnelle',
          message: 'Connectez-vous pour y ranger vos documents : vous seul pourrez les voir.',
          actionLabel: 'Se connecter',
          onAction: () => context.push(Routes.login),
        ),
      );
    }

    final quota = ref.watch(personalQuotaProvider);
    final documents = ref.watch(myDocumentsProvider);
    final stats = ref.watch(myStatsProvider).value ?? const {};

    return Scaffold(
      appBar: AppBar(title: const Text('Ma bibliothèque')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _add,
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
            const SliverToBoxAdapter(child: _Intro()),
            if (quota != null) SliverToBoxAdapter(child: MembershipQuotaBar(quota: quota)),
            if (documents.hasValue)
              ..._content(documents.requireValue.where((document) => document.isPersonal).toList(), stats)
            else if (documents.hasError)
              SliverFillRemaining(
                hasScrollBody: false,
                child: ErrorView(error: documents.error!, onRetry: () => ref.invalidate(myDocumentsProvider)),
              )
            else
              const SliverFillRemaining(hasScrollBody: false, child: BrandLoader()),
            const SliverToBoxAdapter(child: SizedBox(height: 96)),
          ],
        ),
      ),
    );
  }

  List<Widget> _content(List<LibraryDocument> personal, Map<String, DocumentStats> stats) {
    if (personal.isEmpty) {
      return [
        SliverFillRemaining(
          hasScrollBody: false,
          child: EmptyState(
            icon: Icons.lock_person_outlined,
            title: 'Votre bibliothèque est vide',
            message:
                'Rangez-y vos cours, sujets, livres ou modèles de lettres : vous seul pouvez les voir, et vous pourrez les publier quand vous voudrez.',
            actionLabel: 'Ajouter un document',
            onAction: _add,
          ),
        ),
      ];
    }

    int countOf(DocumentKind? kind) => personal.where((document) => kind == null || document.kind == kind).length;
    final shown = personal.where((document) => _kind == null || document.kind == _kind).toList();

    return [
      SliverToBoxAdapter(
        child: SizedBox(
          height: 52,
          child: ListView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
            children: [
              for (final kind in <DocumentKind?>[null, ...DocumentKind.values])
                if (kind == null || countOf(kind) > 0)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      label: Text('${kind?.plural ?? 'Tous'} · ${countOf(kind)}'),
                      selected: _kind == kind,
                      onSelected: (_) => setState(() => _kind = kind),
                    ),
                  ),
            ],
          ),
        ),
      ),
      if (shown.isEmpty)
        SliverToBoxAdapter(
          child: EmptyState(
            compact: true,
            icon: _kind?.icon ?? Icons.inbox_outlined,
            title: 'Rien dans cette catégorie',
            actionLabel: 'Tout afficher',
            onAction: () => setState(() => _kind = null),
          ),
        )
      else
        SliverPadding(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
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

  Future<void> _add() async {
    final kind = await pickDocumentKind(
      context,
      subtitle: 'Il sera rangé dans votre bibliothèque personnelle ; vous pourrez le publier plus tard.',
    );
    if (kind == null || !mounted) return;
    final added = await context.push<bool>(Routes.publishOf(kind, visibility: DocumentVisibility.personal));
    if (added == true) {
      ref.invalidate(myDocumentsProvider);
      ref.invalidate(libraryProvider);
    }
  }
}

class _Intro extends StatelessWidget {
  const _Intro();

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 4),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: colors.primarySoft, borderRadius: BorderRadius.circular(Radii.lg)),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(Icons.lock_person_outlined, color: colors.primaryStrong),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Visible par vous seul', style: context.text.titleSmall?.copyWith(color: colors.primaryStrong)),
                  const SizedBox(height: 2),
                  Text(
                    'Ni publics, ni accessibles avec un code : vos documents ne se perdent plus. Pour en publier un, ouvrez son menu ⋯ puis « Modifier ou publier ».',
                    style: context.text.bodySmall?.copyWith(color: colors.foreground),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
