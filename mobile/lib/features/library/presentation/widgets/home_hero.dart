import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';

/// Haut de l'accueil, comme celui du site : ce qu'on trouve ici, la recherche
/// d'abord, les matières les mieux fournies, puis les quatre familles de
/// documents. Un fond papier uni, sans ombre ni décor.
class HomeHero extends StatelessWidget {
  const HomeHero({super.key, required this.documents});

  /// `null` pendant le chargement.
  final List<LibraryDocument>? documents;

  /// Le papier clair du site (#FDFBF8) ; en thème sombre, le fond de l'écran.
  static const _paper = Color(0xFFFDFBF8);

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final titleStyle = context.text.headlineMedium?.copyWith(fontWeight: FontWeight.w700, height: 1.12);

    return Container(
      width: double.infinity,
      decoration: BoxDecoration(
        color: context.isDark ? colors.background : _paper,
        border: Border(bottom: BorderSide(color: colors.border)),
      ),
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
      child: Column(
        children: [
          FadeSlideIn(
            child: Text.rich(
              TextSpan(
                children: [
                  const TextSpan(text: 'Cours, exercices et sujets d’examen, '),
                  TextSpan(text: 'partagés par des étudiants', style: TextStyle(color: colors.primary)),
                ],
              ),
              textAlign: TextAlign.center,
              style: titleStyle,
            ),
          ),
          const SizedBox(height: 12),
          FadeSlideIn(
            index: 1,
            child: Text(
              'Trouvez le document qu’il vous faut, lisez-le en ligne, et déposez les vôtres pour aider les suivants.',
              textAlign: TextAlign.center,
              style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground, height: 1.4),
            ),
          ),
          const SizedBox(height: 20),
          const FadeSlideIn(index: 2, child: _SearchBar()),
          if (documents case final documents? when documents.isNotEmpty) ...[
            const SizedBox(height: 14),
            FadeSlideIn(index: 3, child: _Popular(documents: documents)),
          ],
          const SizedBox(height: 20),
          FadeSlideIn(index: 4, child: _Kinds(documents: documents)),
        ],
      ),
    );
  }
}

/// La barre de recherche : elle ouvre l'onglet Rechercher. Bordure seule, sans ombre.
class _SearchBar extends StatelessWidget {
  const _SearchBar();

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Pressable(
      onTap: () => context.go(Routes.search),
      scale: .98,
      semanticLabel: 'Rechercher un document',
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        padding: const EdgeInsets.fromLTRB(18, 5, 5, 5),
        decoration: BoxDecoration(
          color: colors.card,
          borderRadius: BorderRadius.circular(999),
          border: Border.all(color: pressed ? colors.primary : colors.border, width: 2),
        ),
        child: Row(
          children: [
            Icon(Icons.search_rounded, color: pressed ? colors.primary : colors.mutedForeground),
            const SizedBox(width: 10),
            Expanded(
              // Une seule ligne, quelle que soit la taille de texte du téléphone.
              child: Text(
                'Un chapitre, un sujet de bac, un auteur…',
                maxLines: 1,
                softWrap: false,
                overflow: TextOverflow.ellipsis,
                style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground),
              ),
            ),
            Container(
              height: 42,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              decoration: BoxDecoration(color: colors.primary, borderRadius: BorderRadius.circular(999)),
              alignment: Alignment.center,
              child: Icon(Icons.search_rounded, size: 20, color: Theme.of(context).colorScheme.onPrimary),
            ),
          ],
        ),
      ),
    );
  }
}

/// Les matières les mieux fournies, en raccourcis à faire défiler.
class _Popular extends StatelessWidget {
  const _Popular({required this.documents});

  final List<LibraryDocument> documents;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final counts = <Discipline, int>{};
    for (final document in documents) {
      if (document.discipline != Discipline.autre) {
        counts[document.discipline] = (counts[document.discipline] ?? 0) + 1;
      }
    }
    final popular = counts.keys.toList()..sort((a, b) => counts[b]!.compareTo(counts[a]!));
    if (popular.isEmpty) return const SizedBox.shrink();

    return SizedBox(
      height: 34,
      child: ListView(
        scrollDirection: Axis.horizontal,
        // Déborde jusqu'aux bords de l'écran, comme un rayon.
        clipBehavior: Clip.none,
        children: [
          Center(
            child: Text('Populaires :', style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
          ),
          for (final discipline in popular.take(6)) ...[
            const SizedBox(width: 8),
            Pressable(
              onTap: () => context.push(Routes.discipline(discipline)),
              scale: .95,
              builder: (context, pressed) => AnimatedContainer(
                duration: Motion.quick,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: colors.card,
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: pressed ? colors.foreground.withValues(alpha: .3) : colors.border),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 8,
                      height: 8,
                      decoration: BoxDecoration(
                        color: discipline.colorFor(Theme.of(context).brightness),
                        shape: BoxShape.circle,
                      ),
                    ),
                    const SizedBox(width: 7),
                    Text(discipline.label, style: context.text.labelLarge),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Les quatre familles de documents, avec leur nombre réel.
class _Kinds extends StatelessWidget {
  const _Kinds({required this.documents});

  final List<LibraryDocument>? documents;

  @override
  Widget build(BuildContext context) {
    const kinds = DocumentKind.values;

    Widget tile(DocumentKind kind) {
      final count = documents?.where((document) => document.kind == kind).length;
      return Expanded(child: _KindTile(kind: kind, count: count));
    }

    return Column(
      children: [
        for (var start = 0; start < kinds.length; start += 2) ...[
          if (start > 0) const SizedBox(height: 10),
          Row(
            children: [
              tile(kinds[start]),
              const SizedBox(width: 10),
              if (start + 1 < kinds.length) tile(kinds[start + 1]) else const Spacer(),
            ],
          ),
        ],
      ],
    );
  }
}

class _KindTile extends StatelessWidget {
  const _KindTile({required this.kind, required this.count});

  final DocumentKind kind;

  /// `null` pendant le chargement.
  final int? count;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final count = this.count;
    return Pressable(
      onTap: () => context.go(Routes.libraryOf(kind)),
      scale: .97,
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        padding: const EdgeInsets.fromLTRB(12, 12, 10, 12),
        decoration: BoxDecoration(
          color: pressed ? colors.primarySoft : colors.card,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: pressed ? colors.primary.withValues(alpha: .4) : colors.border),
        ),
        child: Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: colors.primary.withValues(alpha: .08),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(kind.icon, size: 19, color: colors.primary),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(kind.plural, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleSmall),
                  AnimatedSwitcher(
                    duration: Motion.medium,
                    child: Text(
                      count == null ? '…' : (count > 0 ? plural(count, 'document', 'documents') : 'Parcourir'),
                      key: ValueKey(count),
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                    ),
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
