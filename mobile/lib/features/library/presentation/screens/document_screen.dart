import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/config/app_config.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/launch.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/presentation/widgets/skeleton.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/core/utils/text.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/history_providers.dart';
import 'package:synerzam/features/library/presentation/providers/offline_providers.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_cards.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';
import 'package:synerzam/features/library/presentation/widgets/media_widgets.dart';
import 'package:synerzam/features/library/presentation/widgets/report_sheet.dart';
import 'package:share_plus/share_plus.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Fiche d'un document : ce qu'il est, qui l'a partagé, et de quoi le lire.
class DocumentScreen extends ConsumerStatefulWidget {
  const DocumentScreen({super.key, required this.kind, required this.id});

  final DocumentKind kind;
  final String id;

  @override
  ConsumerState<DocumentScreen> createState() => _DocumentScreenState();
}

class _DocumentScreenState extends ConsumerState<DocumentScreen> {
  bool _viewRecorded = false;
  double? _downloadProgress;

  DocumentKey get _key => (kind: widget.kind, id: widget.id);

  @override
  Widget build(BuildContext context) => ref.watch(documentProvider(_key)).when(
        data: _loaded,
        error: (error, _) => Scaffold(
          appBar: AppBar(),
          body: ErrorView(error: error, onRetry: () => ref.invalidate(documentProvider(_key))),
        ),
        loading: () => Scaffold(appBar: AppBar(), body: const _DocumentSkeleton()),
      );

  Widget _loaded(LibraryDocument document) {
    final user = ref.watch(currentUserProvider);
    final isAuthor = user != null && user.id == document.author.id;
    final locked =
        document.isPrivate && !isAuthor && !ref.watch(unlockedDocumentsProvider).contains(document.id);

    if (!locked && !_viewRecorded) {
      _viewRecorded = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        ref.read(recordViewProvider).call(document, viewerId: user?.id);
        // Les documents publics rejoignent « Reprendre la lecture » sur l'accueil.
        if (!document.isPrivate) ref.read(readingHistoryProvider.notifier).record(document);
      });
    }

    return Scaffold(
      appBar: AppBar(
        actions: [
          AppIconButton(
            tooltip: t('Partager'),
            icon: Icons.ios_share_rounded,
            onPressed: () => _share(document, isAuthor: isAuthor),
          ),
          if (isAuthor)
            AppIconButton(
              tooltip: t('Modifier'),
              icon: Icons.edit_outlined,
              onPressed: () => context.push(Routes.edit(document)),
            )
          else
            PopupMenuButton<void>(
              tooltip: t('Plus'),
              icon: const Icon(Icons.more_vert_rounded),
              itemBuilder: (context) => [
                PopupMenuItem(
                  onTap: () => _report(document),
                  child: Row(
                    children: [Icon(Icons.flag_outlined, size: 20), SizedBox(width: 12), Text(t('Signaler'))],
                  ),
                ),
              ],
            ),
          const SizedBox(width: 4),
        ],
      ),
      body: AnimatedSwitcher(
        duration: Motion.medium,
        child: locked
            ? _PrivateGate(key: const ValueKey('verrou'), document: document)
            : _DocumentBody(key: const ValueKey('fiche'), document: document, onOpen: _open),
      ),
      bottomNavigationBar: locked ? null : _actionBar(document),
    );
  }

  Widget _actionBar(LibraryDocument document) {
    final colors = context.colors;
    final primary = document.media.firstOrNull;
    final files = document.media.where((item) => item.source == MediaSource.upload).toList();
    final stats = ref.watch(documentStatsProvider(document)).value;
    final liked = stats?.isLikedBy(ref.watch(currentUserProvider)?.id) ?? false;

    return DecoratedBox(
      decoration: BoxDecoration(
        color: colors.background,
        border: Border(top: BorderSide(color: colors.border)),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(12, 10, 16, 10),
          child: Row(
            children: [
              LikeButton(liked: liked, onPressed: () => _toggleLike(document)),
              if (document.isDownloadable && files.isNotEmpty) ...[
                const SizedBox(width: 6),
                _DownloadButton(
                  progress: _downloadProgress,
                  onPressed: _downloadProgress != null ? null : () => _chooseDownload(document, files),
                ),
              ],
              const SizedBox(width: 10),
              Expanded(
                child: AppButton(
                  label: primary?.actionLabel ?? t('Aucun fichier'),
                  icon: primary?.actionIcon ?? Icons.block_rounded,
                  trailingIcon: primary == null ? null : Icons.arrow_forward_rounded,
                  expand: true,
                  onPressed: primary == null ? null : () => _open(document, document.media, 0),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  /* ------------------------------------------------------------------
     Actions
     ------------------------------------------------------------------ */

  Future<void> _open(LibraryDocument document, List<MediaItem> media, int index, {bool correction = false}) async {
    final item = media[index];
    if (item.source != MediaSource.upload) return openExternal(context, item.url);
    await context.push(Routes.reader(document, index, correction: correction));
  }

  Future<void> _chooseDownload(LibraryDocument document, List<MediaItem> files) async {
    if (files.length == 1) return _download(document, files.single);
    final chosen = await showModalBottomSheet<MediaItem>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 0, 20, 8),
              child: Text(t('Télécharger'), style: context.text.titleLarge),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Column(
                children: [
                  for (final file in files) MediaRow(item: file, onTap: () => Navigator.pop(context, file)),
                ],
              ),
            ),
            const SizedBox(height: 8),
          ],
        ),
      ),
    );
    if (chosen != null) await _download(document, chosen);
  }

  Future<void> _download(LibraryDocument document, MediaItem file) async {
    final downloads = ref.read(downloadDocumentProvider);
    setState(() => _downloadProgress = 0);
    try {
      final path = await downloads.call(
        document,
        file,
        onProgress: (fraction) {
          if (mounted) setState(() => _downloadProgress = fraction);
        },
      );
      ref.read(documentStatsProvider(document).notifier).recordDownload();
      if (!mounted) return;
      final messenger = ScaffoldMessenger.of(context)..hideCurrentSnackBar();
      messenger.showSnackBar(SnackBar(
        content: Text(t('Fichier enregistré sur l’appareil')),
        action: SnackBarAction(
          label: t('Ouvrir'),
          onPressed: () async {
            try {
              await downloads.open(path);
            } catch (error) {
              if (mounted) showError(context, error);
            }
          },
        ),
      ));
    } catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _downloadProgress = null);
    }
  }

  Future<void> _toggleLike(LibraryDocument document) async {
    final user = ref.read(currentUserProvider);
    if (user == null) return _askToSignIn(t('Connectez-vous pour garder vos documents préférés.'));
    try {
      await ref.read(documentStatsProvider(document).notifier).toggleLike(user.id);
    } catch (error) {
      if (mounted) showError(context, error);
    }
  }

  Future<void> _report(LibraryDocument document) async {
    final user = ref.read(currentUserProvider);
    if (user == null) return _askToSignIn(t('Connectez-vous pour signaler un document.'));
    final reason = await showReportSheet(context);
    if (reason == null || !mounted) return;
    try {
      await ref.read(reportDocumentProvider).call(
            document: document,
            reporterId: user.id,
            reporterName: user.fullName,
            reason: reason,
          );
      if (mounted) showMessage(context, t('Merci, votre signalement a bien été transmis.'));
    } catch (error) {
      if (mounted) showError(context, error);
    }
  }

  void _share(LibraryDocument document, {required bool isAuthor}) {
    final path = switch (document.kind) {
      DocumentKind.course => '/courses/${document.id}',
      DocumentKind.exercise => '/exercises/${document.id}',
      DocumentKind.exam => '/exams/${document.id}',
      DocumentKind.book => '/ouvrages/${document.id}',
    };
    final code = isAuthor && document.isPrivate && document.invitationCode != null
        ? t('\nCode d’accès : {0}', [document.invitationCode])
        : '';
    SharePlus.instance.share(ShareParams(
      subject: document.title,
      text: '${document.title}\n${AppConfig.webBaseUrl}$path$code',
    ));
  }

  void _askToSignIn(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(
        content: Text(message),
        action: SnackBarAction(label: t('Se connecter'), onPressed: () => context.push(Routes.login)),
      ));
  }
}

/// Télécharger : une gélule dont le contour se remplit à mesure que le
/// fichier arrive, puis une coche qui se pose.
class _DownloadButton extends StatefulWidget {
  const _DownloadButton({required this.progress, required this.onPressed});

  /// `null` au repos, 0 au démarrage (durée inconnue), puis de 0 à 1.
  final double? progress;
  final VoidCallback? onPressed;

  @override
  State<_DownloadButton> createState() => _DownloadButtonState();
}

class _DownloadButtonState extends State<_DownloadButton> {
  bool _done = false;

  @override
  void didUpdateWidget(_DownloadButton oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Fin du téléchargement : la coche reste un instant.
    if (oldWidget.progress != null && widget.progress == null) {
      setState(() => _done = true);
      Future.delayed(const Duration(milliseconds: 1400), () {
        if (mounted) setState(() => _done = false);
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final progress = widget.progress;
    return Tooltip(
      message: t('Télécharger'),
      child: Pressable(
        onTap: widget.onPressed,
        scale: .9,
        semanticLabel: t('Télécharger'),
        builder: (context, pressed) => AnimatedContainer(
          duration: Motion.quick,
          width: 54,
          height: 54,
          decoration: BoxDecoration(
            color: pressed ? colors.primarySoft : colors.card,
            shape: BoxShape.circle,
            border: Border.all(color: colors.input, width: 1.2),
          ),
          child: Stack(
            alignment: Alignment.center,
            children: [
              if (progress != null)
                SizedBox.expand(
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(end: progress),
                    duration: Motion.quick,
                    builder: (context, value, _) => CircularProgressIndicator(
                      strokeWidth: 3,
                      value: progress == 0 ? null : value,
                      strokeCap: StrokeCap.round,
                    ),
                  ),
                ),
              AnimatedSwitcher(
                duration: Motion.medium,
                transitionBuilder: (child, animation) => ScaleTransition(
                  scale: CurvedAnimation(parent: animation, curve: Curves.elasticOut),
                  child: child,
                ),
                child: _done
                    ? Icon(Icons.check_rounded, key: const ValueKey('fini'), color: colors.success)
                    : progress != null
                        ? Text(
                            progress == 0 ? '' : '${(progress * 100).round()}',
                            key: const ValueKey('avance'),
                            style: context.text.labelSmall?.copyWith(letterSpacing: 0),
                          )
                        : Icon(Icons.download_rounded, key: const ValueKey('repos'), color: colors.foreground),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/* ------------------------------------------------------------------
   Contenu de la fiche
   ------------------------------------------------------------------ */

typedef _OpenMedia = Future<void> Function(LibraryDocument document, List<MediaItem> media, int index,
    {bool correction});

class _DocumentBody extends ConsumerWidget {
  const _DocumentBody({super.key, required this.document, required this.onOpen});

  final LibraryDocument document;
  final _OpenMedia onOpen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;
    final tint = document.discipline.colorFor(Theme.of(context).brightness);
    final library = ref.watch(libraryProvider).value;
    final similar = library == null ? const <LibraryDocument>[] : similarDocuments(library, document);
    // Les documents publics de la même personne, comme la colonne « Partagé par » du site.
    final byAuthor = library == null || document.author.id.isEmpty
        ? const <LibraryDocument>[]
        : library.where((other) => other.author.id == document.author.id).toList();
    final otherByAuthor = byAuthor.where((other) => other.id != document.id).take(10).toList();
    final stats = ref.watch(libraryStatsProvider).value ?? const {};
    final exam = document.exam;

    return ListView(
      padding: const EdgeInsets.only(bottom: 32),
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 0),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              DocumentThumb(document: document, width: 112),
              const SizedBox(width: 18),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(document.discipline.icon, size: 16, color: tint),
                        const SizedBox(width: 6),
                        Flexible(
                          child: Text(document.discipline.label, style: context.text.labelLarge?.copyWith(color: tint)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(document.title, style: context.text.headlineSmall),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        Tag(label: exam?.label() ?? document.book?.type.short ?? document.kind.label, icon: document.book?.type.icon ?? document.kind.icon),
                        Tag(label: document.format.label, icon: document.format.icon),
                        if (document.visibility != DocumentVisibility.public)
                          Tag(label: document.visibility.label, icon: document.visibility.icon),
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 20),
        _AuthorRow(document: document, sharedCount: byAuthor.length),
        const SizedBox(height: 8),
        _StatsRow(document: document),
        if (canSaveOffline(document)) _OfflineCard(document: document),
        if (document.description.trim().isNotEmpty)
          _Section(
            title: t('À propos'),
            child: Text(document.description.trim(), style: context.text.bodyLarge?.copyWith(height: 1.55)),
          ),
        if (exam != null)
          _Section(
            title: t('L’épreuve'),
            child: Panel(
              color: colors.surface,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
              child: Column(
                children: [
                  _InfoLine(label: t('Type'), value: exam.type.label),
                  if (exam.year > 0) _InfoLine(label: t('Année'), value: '${exam.year}'),
                  if (exam.session != null) _InfoLine(label: t('Session'), value: exam.session!),
                  if (exam.track != null) _InfoLine(label: t('Série'), value: exam.track!, last: true),
                ],
              ),
            ),
          ),
        if (document.book != null)
          Builder(
            builder: (context) {
              final book = document.book!;
              final rows = [
                (t('Type'), book.type.label),
                if (book.author != null) (t('Auteur'), book.author!),
                if (book.publisher != null) (t('Éditeur'), book.publisher!),
                if (book.year != null) (t('Année'), '${book.year}'),
              ];
              return _Section(
                title: t('L’ouvrage'),
                child: Panel(
                  color: colors.surface,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                  child: Column(
                    children: [
                      for (final (index, (label, value)) in rows.indexed)
                        _InfoLine(label: label, value: value, last: index == rows.length - 1),
                    ],
                  ),
                ),
              );
            },
          ),
        if (document.media.isNotEmpty)
          _Section(
            title: document.media.length > 1 ? t('Contenu · {0}', [document.media.length]) : t('Contenu'),
            child: Column(
              children: [
                for (final (index, item) in document.media.indexed)
                  MediaRow(item: item, onTap: () => onOpen(document, document.media, index)),
              ],
            ),
          ),
        if (document.supportsCorrection)
          _Section(
            title: document.isExam ? t('Corrigé') : t('Correction'),
            child: _CorrectionBlock(document: document, onOpen: onOpen),
          ),
        if (otherByAuthor.isNotEmpty) ...[
          const SizedBox(height: 32),
          SectionHeader(
            title: t('Du même auteur'),
            actionLabel: t('Voir le profil'),
            onAction: () => context.push(Routes.author(document.author.id)),
          ),
          DocumentShelf(documents: otherByAuthor, stats: stats, cardWidth: 128),
        ],
        if (similar.isNotEmpty) ...[
          const SizedBox(height: 32),
          SectionHeader(
            title: t('Dans la même matière'),
            onAction: () => context.push(Routes.discipline(document.discipline)),
          ),
          DocumentShelf(documents: similar, stats: stats, cardWidth: 128),
        ],
      ],
    );
  }
}

/// Lire sans connexion : enregistrer le document sur le téléphone, suivre
/// l'enregistrement, puis le retirer pour libérer de la place.
class _OfflineCard extends ConsumerWidget {
  const _OfflineCard({required this.document});

  final LibraryDocument document;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;
    final offline = ref.watch(offlineProvider);
    final saved = offline.find(document);
    final progress = offline.progress[offlineKeyOf(document)];

    Future<void> save() async {
      try {
        await ref.read(offlineProvider.notifier).save(document);
        if (context.mounted) showMessage(context, t('Enregistré : vous pourrez le lire sans connexion.'));
      } catch (error) {
        if (context.mounted) showError(context, error);
      }
    }

    Future<void> remove() async {
      await ref.read(offlineProvider.notifier).remove(offlineKeyOf(document));
      if (context.mounted) showMessage(context, t('Retiré de vos documents hors ligne.'));
    }

    final (icon, iconColor, title, detail) = switch ((saved, progress)) {
      (_, final double fraction) => (
          Icons.downloading_rounded,
          colors.primary,
          t('Enregistrement…'),
          fraction == 0 ? t('Préparation') : '${(fraction * 100).round()} %',
        ),
      (final SavedDocument entry, _) => (
          Icons.offline_pin_rounded,
          colors.success,
          t('Disponible hors ligne'),
          t('Sur ce téléphone · {0}', [formatFileSize(entry.bytes)]),
        ),
      _ => (
          Icons.download_for_offline_outlined,
          colors.foreground,
          t('Lire sans connexion'),
          t('Gardez ce document sur votre téléphone.'),
        ),
    };

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
      child: AnimatedContainer(
        duration: Motion.medium,
        curve: Motion.curve,
        padding: const EdgeInsets.fromLTRB(14, 12, 10, 12),
        decoration: BoxDecoration(
          color: saved != null ? colors.success.withValues(alpha: .07) : colors.surface,
          borderRadius: BorderRadius.circular(Radii.lg),
          border: Border.all(color: saved != null ? colors.success.withValues(alpha: .35) : colors.border),
        ),
        child: Column(
          children: [
            Row(
              children: [
                AnimatedSwitcher(
                  duration: Motion.medium,
                  transitionBuilder: (child, animation) => ScaleTransition(
                    scale: CurvedAnimation(parent: animation, curve: Curves.elasticOut),
                    child: child,
                  ),
                  child: Icon(icon, key: ValueKey(icon), color: iconColor, size: 26),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: context.text.titleSmall),
                      Text(detail, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                    ],
                  ),
                ),
                if (progress == null)
                  saved == null
                      ? AppButton.secondary(
                          label: t('Enregistrer'),
                          icon: Icons.download_rounded,
                          size: AppButtonSize.small,
                          onPressed: save,
                        )
                      : AppButton.ghost(label: t('Retirer'), size: AppButtonSize.small, onPressed: remove),
              ],
            ),
            if (progress != null) ...[
              const SizedBox(height: 10),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: TweenAnimationBuilder<double>(
                  tween: Tween(end: progress),
                  duration: Motion.quick,
                  builder: (context, value, _) =>
                      LinearProgressIndicator(value: progress == 0 ? null : value, minHeight: 5),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// La personne qui a partagé le document : une carte, comme sur le site.
class _AuthorRow extends StatelessWidget {
  const _AuthorRow({required this.document, required this.sharedCount});

  final LibraryDocument document;

  /// Ses documents publics, celui-ci compris ; 0 tant que le fonds n'est pas chargé.
  final int sharedCount;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final author = document.author;
    return Pressable(
      onTap: author.id.isEmpty ? null : () => context.push(Routes.author(author.id)),
      scale: .98,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 4),
        child: Panel(
          padding: const EdgeInsets.fromLTRB(14, 12, 10, 12),
          child: Row(
          children: [
            InitialsAvatar(initials: initialsOf(author.name), size: 42, imageUrl: author.avatarUrl),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(author.name, style: context.text.titleSmall),
                  Text(
                    [
                      if (sharedCount > 0) plural(sharedCount, 'document partagé', 'documents partagés'),
                      t('publié {0}', [formatRelativeDate(document.publishedAt)]),
                    ].join(' · '),
                    maxLines: 2,
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ],
              ),
            ),
            if (author.id.isNotEmpty) Icon(Icons.chevron_right_rounded, color: colors.mutedForeground),
          ],
        ),
        ),
      ),
    );
  }
}

class _StatsRow extends ConsumerWidget {
  const _StatsRow({required this.document});

  final LibraryDocument document;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final stats = ref.watch(documentStatsProvider(document)).value;
    final colors = context.colors;

    Widget item(IconData icon, int? value, String label) => Expanded(
          child: Column(
            children: [
              AnimatedSwitcher(
                duration: Motion.medium,
                child: Text(
                  value == null ? '–' : formatCount(value),
                  key: ValueKey(value),
                  style: context.text.titleLarge,
                ),
              ),
              const SizedBox(height: 2),
              // « téléchargements » est long : la ligne se réduit plutôt que de déborder.
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(icon, size: 14, color: colors.mutedForeground),
                    const SizedBox(width: 4),
                    Text(label, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                  ],
                ),
              ),
            ],
          ),
        );

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Panel(
        padding: const EdgeInsets.symmetric(vertical: 14),
        child: Row(
          children: [
            item(Icons.visibility_outlined, stats?.views, t('vues')),
            Container(width: 1, height: 32, color: colors.border),
            item(Icons.download_outlined, stats?.downloads, t('téléchargements')),
            Container(width: 1, height: 32, color: colors.border),
            item(Icons.favorite_border_rounded, stats?.likes, t('j’aime')),
          ],
        ),
      ),
    );
  }
}

class _CorrectionBlock extends ConsumerWidget {
  const _CorrectionBlock({required this.document, required this.onOpen});

  final LibraryDocument document;
  final _OpenMedia onOpen;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final colors = context.colors;

    Widget note(IconData icon, String text, Color color) => Panel(
          color: colors.surface,
          child: Row(
            children: [
              Icon(icon, color: color, size: 20),
              const SizedBox(width: 12),
              Expanded(child: Text(text, style: context.text.bodyMedium)),
            ],
          ),
        );

    if (document.correctionIncluded) {
      return note(Icons.check_circle_outline_rounded, t('La correction figure dans le document lui-même.'), colors.success);
    }
    if (!document.hasCorrection) {
      return note(Icons.hourglass_empty_rounded, t('Pas encore de correction pour ce document.'), colors.mutedForeground);
    }

    return ref.watch(correctionProvider(document)).when(
          data: (correction) {
            if (correction == null || correction.media.isEmpty) {
              return note(Icons.help_outline_rounded, t('La correction n’est pas disponible.'), colors.mutedForeground);
            }
            return Column(
              children: [
                for (final (index, item) in correction.media.indexed)
                  MediaRow(item: item, onTap: () => onOpen(document, correction.media, index, correction: true)),
              ],
            );
          },
          error: (error, _) => note(Icons.error_outline_rounded, t('La correction n’a pas pu être chargée.'), colors.destructive),
          loading: () => const SkeletonScope(child: Skeleton(height: 56, radius: Radii.md)),
        );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.child});

  final String title;
  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(20, 28, 20, 0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(title, style: context.text.titleMedium),
            const SizedBox(height: 10),
            child,
          ],
        ),
      );
}

class _InfoLine extends StatelessWidget {
  const _InfoLine({required this.label, required this.value, this.last = false});

  final String label;
  final String value;
  final bool last;

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          border: last ? null : Border(bottom: BorderSide(color: context.colors.border)),
        ),
        child: Row(
          children: [
            SizedBox(
              width: 96,
              child: Text(label, style: context.text.bodyMedium?.copyWith(color: context.colors.mutedForeground)),
            ),
            Expanded(child: Text(value, style: context.text.bodyMedium?.copyWith(fontWeight: FontWeight.w600))),
          ],
        ),
      );
}

/// Document privé : le code d'accès donné par l'auteur l'ouvre.
class _PrivateGate extends ConsumerStatefulWidget {
  const _PrivateGate({super.key, required this.document});

  final LibraryDocument document;

  @override
  ConsumerState<_PrivateGate> createState() => _PrivateGateState();
}

class _PrivateGateState extends ConsumerState<_PrivateGate> {
  final _code = TextEditingController();
  String? _error;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  void _submit() {
    final expected = widget.document.invitationCode?.trim().toUpperCase();
    if (expected != null && _code.text.trim().toUpperCase() == expected) {
      ref.read(unlockedDocumentsProvider.notifier).unlock(widget.document.id);
    } else {
      setState(() => _error = t('Code incorrect. Vérifiez-le auprès de l’auteur.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return ListView(
      padding: const EdgeInsets.fromLTRB(28, 24, 28, 28),
      children: [
        Center(child: DocumentThumb(document: widget.document, width: 120, showBadges: false)),
        const SizedBox(height: 28),
        Icon(Icons.lock_outline_rounded, color: colors.mutedForeground),
        const SizedBox(height: 10),
        Text(t('Document privé'), textAlign: TextAlign.center, style: context.text.headlineSmall),
        const SizedBox(height: 8),
        Text(
          t('{0} partage ce document sur invitation. Saisissez le code d’accès qu’il ou elle vous a transmis.', [widget.document.author.name]),
          textAlign: TextAlign.center,
          style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground),
        ),
        const SizedBox(height: 24),
        TextField(
          controller: _code,
          textAlign: TextAlign.center,
          textCapitalization: TextCapitalization.characters,
          autocorrect: false,
          maxLength: 12,
          style: context.text.titleLarge?.copyWith(letterSpacing: 4),
          onChanged: (_) => setState(() => _error = null),
          onSubmitted: (_) => _submit(),
          decoration: InputDecoration(hintText: t('CODE'), counterText: '', errorText: _error),
        ),
        const SizedBox(height: 14),
        AppButton(
          label: t('Ouvrir le document'),
          icon: Icons.lock_open_rounded,
          trailingIcon: Icons.arrow_forward_rounded,
          expand: true,
          onPressed: _submit,
        ),
      ],
    );
  }
}

class _DocumentSkeleton extends StatelessWidget {
  const _DocumentSkeleton();

  @override
  Widget build(BuildContext context) => const SkeletonScope(
        child: Padding(
          padding: EdgeInsets.fromLTRB(20, 4, 20, 0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Skeleton(width: 112, height: 156, radius: 6),
                  SizedBox(width: 18),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Skeleton.line(width: 90),
                        SizedBox(height: 14),
                        Skeleton(height: 22),
                        SizedBox(height: 8),
                        Skeleton(height: 22, width: 140),
                        SizedBox(height: 16),
                        Skeleton(height: 20, width: 110),
                      ],
                    ),
                  ),
                ],
              ),
              SizedBox(height: 28),
              Skeleton(height: 44, radius: 999),
              SizedBox(height: 16),
              Skeleton(height: 70, radius: Radii.lg),
              SizedBox(height: 28),
              Skeleton.line(width: 100),
              SizedBox(height: 12),
              Skeleton.line(),
              SizedBox(height: 8),
              Skeleton.line(),
              SizedBox(height: 8),
              Skeleton.line(width: 200),
            ],
          ),
        ),
      );
}
