import 'dart:io';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/presentation/widgets/brand_loader.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:pdfx/pdfx.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/providers/offline_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/media_widgets.dart';
import 'package:video_player/video_player.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Lecteur plein écran : PDF, image, vidéo ou audio, dans l'application.
class ReaderScreen extends ConsumerWidget {
  const ReaderScreen({
    super.key,
    required this.kind,
    required this.id,
    required this.mediaIndex,
    this.fromCorrection = false,
  });

  final DocumentKind kind;
  final String id;
  final int mediaIndex;
  final bool fromCorrection;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final documentAsync = ref.watch(documentProvider((kind: kind, id: id)));
    final document = documentAsync.value;
    if (document == null) {
      return Scaffold(
        appBar: AppBar(),
        body: documentAsync.hasError
            ? ErrorView(error: documentAsync.error!)
            : const BrandLoader(),
      );
    }

    // Un lien direct vers le lecteur ne contourne pas le code d'accès.
    final user = ref.watch(currentUserProvider);
    final locked = document.isPrivate &&
        user?.id != document.author.id &&
        !ref.watch(unlockedDocumentsProvider).contains(document.id);
    if (locked) {
      return Scaffold(
        appBar: AppBar(),
        body: EmptyState(icon: Icons.lock_outline_rounded, title: t('Document privé'), message: t('Ouvrez la fiche du document et saisissez son code d’accès.')),
      );
    }

    List<MediaItem>? media = document.media;
    if (fromCorrection) {
      final correction = ref.watch(correctionProvider(document));
      if (!correction.hasValue) {
        return Scaffold(
          appBar: AppBar(),
          body: correction.hasError ? ErrorView(error: correction.error!) : const BrandLoader(),
        );
      }
      media = correction.value?.media;
    }

    final item = (media != null && mediaIndex >= 0 && mediaIndex < media.length) ? media[mediaIndex] : null;
    if (item == null) {
      return Scaffold(appBar: AppBar(), body: ErrorView(error: NotFoundFailure(t('Ce fichier est introuvable.'))));
    }

    // Fichier enregistré pour la lecture hors ligne : il s'ouvre sans réseau.
    final saved = fromCorrection ? null : ref.watch(offlineProvider).find(document);
    final localPath = saved?.pathOf(item);
    final local = localPath != null && File(localPath).existsSync() ? localPath : null;

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(item.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleMedium),
            Text(
              document.title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground),
            ),
          ],
        ),
        actions: [
          if (document.isDownloadable) _DownloadButton(document: document, item: item),
          const SizedBox(width: 4),
        ],
      ),
      backgroundColor: context.colors.surface,
      body: SafeArea(
        top: false,
        child: switch (item) {
          _ when item.isPdf => _PdfReader(url: item.url, localPath: local),
          _ when item.isImage => _ImageReader(url: item.url, localPath: local),
          _ when item.format == DocumentFormat.video || item.format == DocumentFormat.audio =>
            _MediaPlayer(url: item.url, localPath: local, audioOnly: item.format == DocumentFormat.audio),
          _ => _ExternalFile(document: document, item: item, localPath: local),
        },
      ),
    );
  }
}

/* ------------------------------------------------------------------
   PDF
   ------------------------------------------------------------------ */

class _PdfReader extends ConsumerStatefulWidget {
  const _PdfReader({required this.url, this.localPath});

  final String url;

  /// Copie enregistrée sur l'appareil, lue à la place du réseau.
  final String? localPath;

  @override
  ConsumerState<_PdfReader> createState() => _PdfReaderState();
}

class _PdfReaderState extends ConsumerState<_PdfReader> {
  PdfControllerPinch? _controller;
  Object? _error;
  double _progress = 0;
  int _page = 1;
  int _pages = 0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _error = null;
      _progress = 0;
    });
    try {
      final local = widget.localPath;
      if (local != null) {
        setState(() => _controller = PdfControllerPinch(document: PdfDocument.openFile(local)));
        return;
      }
      final bytes = await ref.read(downloadServiceProvider).fetchBytes(
        widget.url,
        onProgress: (fraction) {
          if (mounted) setState(() => _progress = fraction);
        },
      );
      if (!mounted) return;
      setState(() => _controller = PdfControllerPinch(document: PdfDocument.openData(bytes)));
    } catch (error) {
      if (mounted) setState(() => _error = error);
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    if (_error != null) return ErrorView(error: _error!, onRetry: _load);

    final controller = _controller;
    if (controller == null) {
      return Center(
        child: SizedBox(
          width: 200,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(t('Ouverture du document…'), style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground)),
              const SizedBox(height: 14),
              ClipRRect(
                borderRadius: BorderRadius.circular(999),
                child: LinearProgressIndicator(value: _progress == 0 ? null : _progress, minHeight: 4),
              ),
            ],
          ),
        ),
      );
    }

    return Stack(
      children: [
        PdfViewPinch(
          controller: controller,
          padding: 12,
          onDocumentLoaded: (document) => setState(() => _pages = document.pagesCount),
          onPageChanged: (page) => setState(() => _page = page),
          onDocumentError: (error) => setState(() => _error = UnknownFailure(t('Ce PDF ne peut pas être affiché.'))),
        ),
        if (_pages > 0)
          Positioned(
            bottom: 16,
            left: 0,
            right: 0,
            child: Center(
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
                decoration: BoxDecoration(color: colors.ink.withValues(alpha: .86), borderRadius: BorderRadius.circular(999)),
                child: Text(
                  '$_page / $_pages',
                  style: context.text.labelMedium?.copyWith(color: colors.inkForeground),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/* ------------------------------------------------------------------
   Image
   ------------------------------------------------------------------ */

class _ImageReader extends StatelessWidget {
  const _ImageReader({required this.url, this.localPath});

  final String url;
  final String? localPath;

  @override
  Widget build(BuildContext context) => InteractiveViewer(
        maxScale: 5,
        child: Center(
          child: localPath != null
              ? Image.file(
                  File(localPath!),
                  fit: BoxFit.contain,
                  errorBuilder: (_, _, _) => ErrorView(error: UnknownFailure(t('Cette image ne peut pas être affichée.'))),
                )
              : CachedNetworkImage(
            imageUrl: url,
            fit: BoxFit.contain,
            placeholder: (_, _) => const CircularProgressIndicator(),
            errorWidget: (_, _, _) => ErrorView(error: UnknownFailure(t('Cette image ne peut pas être affichée.'))),
          ),
        ),
      );
}

/* ------------------------------------------------------------------
   Vidéo et audio
   ------------------------------------------------------------------ */

class _MediaPlayer extends StatefulWidget {
  const _MediaPlayer({required this.url, required this.audioOnly, this.localPath});

  final String url;
  final bool audioOnly;
  final String? localPath;

  @override
  State<_MediaPlayer> createState() => _MediaPlayerState();
}

class _MediaPlayerState extends State<_MediaPlayer> {
  late final _controller = widget.localPath != null
      ? VideoPlayerController.file(File(widget.localPath!))
      : VideoPlayerController.networkUrl(Uri.parse(widget.url));
  late final Future<void> _ready = _controller.initialize().then((_) => _controller.play());

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  String _time(Duration value) {
    final minutes = value.inMinutes.remainder(60).toString().padLeft(2, '0');
    final seconds = value.inSeconds.remainder(60).toString().padLeft(2, '0');
    return value.inHours > 0 ? '${value.inHours}:$minutes:$seconds' : '$minutes:$seconds';
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return FutureBuilder(
      future: _ready,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return ErrorView(error: UnknownFailure(t('Ce média ne peut pas être lu.')));
        }
        if (snapshot.connectionState != ConnectionState.done) {
          return const BrandLoader();
        }
        return Column(
          children: [
            Expanded(
              child: Center(
                child: widget.audioOnly
                    ? Container(
                        width: 160,
                        height: 160,
                        decoration: BoxDecoration(color: colors.primarySoft, shape: BoxShape.circle),
                        child: Icon(Icons.graphic_eq_rounded, size: 64, color: colors.primaryStrong),
                      )
                    : AspectRatio(aspectRatio: _controller.value.aspectRatio, child: VideoPlayer(_controller)),
              ),
            ),
            ValueListenableBuilder(
              valueListenable: _controller,
              builder: (context, value, _) => Container(
                color: colors.background,
                padding: const EdgeInsets.fromLTRB(12, 10, 20, 12),
                child: Row(
                  children: [
                    IconButton.filled(
                      onPressed: () => value.isPlaying ? _controller.pause() : _controller.play(),
                      icon: Icon(value.isPlaying ? Icons.pause_rounded : Icons.play_arrow_rounded),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: VideoProgressIndicator(
                        _controller,
                        allowScrubbing: true,
                        padding: const EdgeInsets.symmetric(vertical: 10),
                        colors: VideoProgressColors(
                          playedColor: colors.primary,
                          bufferedColor: colors.input,
                          backgroundColor: colors.muted,
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Text(
                      '${_time(value.position)} / ${_time(value.duration)}',
                      style: context.text.labelMedium?.copyWith(
                        color: colors.mutedForeground,
                        fontFeatures: const [FontFeature.tabularFigures()],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/* ------------------------------------------------------------------
   Autres formats : ouverts par une application de l'appareil
   ------------------------------------------------------------------ */

class _ExternalFile extends ConsumerStatefulWidget {
  const _ExternalFile({required this.document, required this.item, this.localPath});

  final LibraryDocument document;
  final MediaItem item;
  final String? localPath;

  @override
  ConsumerState<_ExternalFile> createState() => _ExternalFileState();
}

class _ExternalFileState extends ConsumerState<_ExternalFile> {
  bool _busy = false;

  Future<void> _openWithDevice() async {
    setState(() => _busy = true);
    try {
      final downloads = ref.read(downloadDocumentProvider);
      // Déjà enregistré hors ligne : on l'ouvre directement, sans le retélécharger.
      final path = widget.localPath ?? await downloads.call(widget.document, widget.item);
      await downloads.open(path);
    } catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(color: colors.background, borderRadius: BorderRadius.circular(Radii.lg)),
              child: Icon(widget.item.icon, size: 34, color: colors.foreground),
            ),
            const SizedBox(height: 18),
            Text(widget.item.name, textAlign: TextAlign.center, style: context.text.titleMedium),
            const SizedBox(height: 6),
            Text(
              widget.document.isDownloadable
                  ? t('Ce format s’ouvre avec une application de votre appareil.')
                  : t('L’auteur n’autorise pas le téléchargement de ce fichier.'),
              textAlign: TextAlign.center,
              style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground),
            ),
            if (widget.document.isDownloadable) ...[
              const SizedBox(height: 22),
              AppButton(
                label: widget.localPath != null ? t('Ouvrir') : t('Télécharger et ouvrir'),
                icon: Icons.open_in_new_rounded,
                loading: _busy,
                onPressed: _openWithDevice,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _DownloadButton extends ConsumerStatefulWidget {
  const _DownloadButton({required this.document, required this.item});

  final LibraryDocument document;
  final MediaItem item;

  @override
  ConsumerState<_DownloadButton> createState() => _DownloadButtonState();
}

class _DownloadButtonState extends ConsumerState<_DownloadButton> {
  bool _busy = false;

  Future<void> _download() async {
    setState(() => _busy = true);
    final downloads = ref.read(downloadDocumentProvider);
    try {
      final path = await downloads.call(widget.document, widget.item);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(
          content: Text(t('Fichier enregistré sur l’appareil')),
          action: SnackBarAction(label: t('Ouvrir'), onPressed: () => downloads.open(path)),
        ));
    } catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (widget.item.source != MediaSource.upload) return const SizedBox.shrink();
    return IconButton(
      tooltip: t('Télécharger'),
      onPressed: _busy ? null : _download,
      icon: _busy
          ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2))
          : const Icon(Icons.download_rounded),
    );
  }
}
