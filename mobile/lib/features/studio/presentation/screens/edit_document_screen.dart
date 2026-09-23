import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/brand_loader.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/features/membership/presentation/membership_providers.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/usecases/publish_document.dart';
import 'package:synerzam/features/studio/presentation/providers/studio_providers.dart';
import 'package:synerzam/features/studio/presentation/widgets/book_fields.dart';
import 'package:synerzam/features/studio/presentation/widgets/exam_fields.dart';
import 'package:synerzam/features/studio/presentation/widgets/visibility_picker.dart';

/// Modification d'un document : textes, diffusion, épreuve, fiche d'ouvrage.
class EditDocumentScreen extends ConsumerWidget {
  const EditDocumentScreen({super.key, required this.kind, required this.id});

  final DocumentKind kind;
  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) => ref.watch(documentProvider((kind: kind, id: id))).when(
        data: (document) {
          final user = ref.watch(currentUserProvider);
          if (user == null || user.id != document.author.id) {
            return Scaffold(appBar: AppBar(), body: const ErrorView(error: PermissionFailure()));
          }
          return _EditForm(document: document);
        },
        error: (error, _) => Scaffold(appBar: AppBar(), body: ErrorView(error: error)),
        loading: () => Scaffold(appBar: AppBar(), body: const BrandLoader()),
      );
}

class _EditForm extends ConsumerStatefulWidget {
  const _EditForm({required this.document});

  final LibraryDocument document;

  @override
  ConsumerState<_EditForm> createState() => _EditFormState();
}

class _EditFormState extends ConsumerState<_EditForm> {
  late final _title = TextEditingController(text: widget.document.title);
  late final _description = TextEditingController(text: widget.document.description);
  late final _track = TextEditingController(text: widget.document.exam?.track ?? '');
  late final _bookAuthor = TextEditingController(text: widget.document.book?.author ?? '');
  late final _publisher = TextEditingController(text: widget.document.book?.publisher ?? '');
  late DocumentVisibility _visibility = widget.document.visibility;
  late bool _downloadable = widget.document.isDownloadable;
  late ExamType _examType = widget.document.exam?.type ?? ExamType.devoir;
  late int _year = widget.document.exam?.year ?? DateTime.now().year;
  late String? _session = widget.document.exam?.session;
  late BookType? _bookType = widget.document.book?.type;
  late int? _bookYear = widget.document.book?.year;
  late bool _rightsConfirmed = widget.document.rightsConfirmed;
  bool _busy = false;

  /// La case n'apparaît que si la déclaration manque encore.
  bool get _askRights =>
      needsSharingRights(widget.document.kind, _visibility) && !widget.document.rightsConfirmed;

  @override
  void dispose() {
    for (final controller in [_title, _description, _track, _bookAuthor, _publisher]) {
      controller.dispose();
    }
    super.dispose();
  }

  void _refresh() {
    final document = widget.document;
    ref.invalidate(libraryProvider);
    ref.invalidate(myDocumentsProvider);
    ref.invalidate(documentProvider((kind: document.kind, id: document.id)));
  }

  Future<void> _save() async {
    final document = widget.document;

    // Ranger un document de plus chez soi demande de la place.
    if (_visibility == DocumentVisibility.personal && document.visibility != DocumentVisibility.personal) {
      final quota = await readPersonalQuota(ref);
      if (quota.isFull) {
        if (mounted) await offerUpgrade(context, quota);
        return;
      }
    }

    final track = _track.text.trim();
    final bookAuthor = _bookAuthor.text.trim();
    final publisher = _publisher.text.trim();
    setState(() => _busy = true);
    try {
      await ref.read(updateDocumentProvider).call(
            document,
            DocumentChanges(
              title: _title.text,
              description: _description.text,
              visibility: _visibility,
              invitationCode: document.invitationCode,
              isDownloadable: _downloadable,
              exam: document.isExam
                  ? ExamInfo(type: _examType, year: _year, session: _session, track: track.isEmpty ? null : track)
                  : null,
              book: document.isBook
                  ? BookInfo(
                      type: _bookType ?? BookType.autre,
                      author: bookAuthor.isEmpty ? null : bookAuthor,
                      publisher: publisher.isEmpty ? null : publisher,
                      year: _bookYear,
                    )
                  : null,
              rightsConfirmed: _rightsConfirmed,
            ),
          );
      _refresh();
      if (!mounted) return;
      showMessage(
        context,
        _visibility == document.visibility
            ? 'Modifications enregistrées'
            : switch (_visibility) {
                DocumentVisibility.public => 'Document publié dans la bibliothèque',
                DocumentVisibility.private => 'Document désormais accessible avec un code',
                DocumentVisibility.personal => 'Document rangé dans votre bibliothèque personnelle',
              },
      );
      context.pop();
    } catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _delete() async {
    final document = widget.document;
    final confirmed = await confirmAction(
      context,
      title: 'Supprimer ce document ?',
      message:
          '« ${document.title} » sera retiré de SynerZam${document.supportsCorrection ? ', avec sa correction' : ''}. Cette action est définitive.',
      confirmLabel: 'Supprimer',
      destructive: true,
    );
    if (!confirmed || !mounted) return;
    setState(() => _busy = true);
    try {
      await ref.read(deleteDocumentProvider).call(document);
      _refresh();
      if (!mounted) return;
      showMessage(context, 'Document supprimé');
      context.go(Routes.studio);
    } catch (error) {
      if (mounted) {
        setState(() => _busy = false);
        showError(context, error);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final document = widget.document;
    final colors = context.colors;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Modifier'),
        actions: [
          TextButton(onPressed: _busy ? null : _save, child: const Text('Enregistrer')),
          const SizedBox(width: 8),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        children: [
          Row(
            children: [
              DocumentThumb(document: document, width: 64, showBadges: false),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      document.exam?.label() ?? document.book?.type.label ?? document.kind.label,
                      style: context.text.labelLarge,
                    ),
                    Text(
                      '${document.discipline.label} · ${document.media.length} fichier${document.media.length > 1 ? 's' : ''}',
                      style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          TextField(
            controller: _title,
            textCapitalization: TextCapitalization.sentences,
            maxLength: 140,
            decoration: const InputDecoration(labelText: 'Titre'),
          ),
          const SizedBox(height: 4),
          TextField(
            controller: _description,
            textCapitalization: TextCapitalization.sentences,
            minLines: 3,
            maxLines: 8,
            decoration: const InputDecoration(labelText: 'Description', alignLabelWithHint: true),
          ),
          if (document.isExam) ...[
            const SizedBox(height: 28),
            Text('L’épreuve', style: context.text.titleMedium),
            const SizedBox(height: 14),
            ExamFields(
              type: _examType,
              year: _year,
              session: _session,
              track: _track,
              onTypeChanged: (value) => setState(() => _examType = value),
              onYearChanged: (value) => setState(() => _year = value),
              onSessionChanged: (value) => setState(() => _session = value),
            ),
          ],
          if (document.isBook) ...[
            const SizedBox(height: 28),
            Text('L’ouvrage', style: context.text.titleMedium),
            const SizedBox(height: 14),
            BookFields(
              type: _bookType,
              onTypeChanged: (value) => setState(() => _bookType = value),
              author: _bookAuthor,
              publisher: _publisher,
              year: _bookYear,
              onYearChanged: (value) => setState(() => _bookYear = value),
            ),
          ],
          const SizedBox(height: 28),
          Text('Diffusion', style: context.text.titleMedium),
          const SizedBox(height: 12),
          VisibilityPicker(value: _visibility, onChanged: (value) => setState(() => _visibility = value)),
          AnimatedSize(
            duration: Motion.medium,
            curve: Motion.curve,
            child: !_askRights
                ? const SizedBox(width: double.infinity)
                : Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: SharingRightsCheck(
                      value: _rightsConfirmed,
                      onChanged: (value) => setState(() => _rightsConfirmed = value),
                    ),
                  ),
          ),
          AnimatedSize(
            duration: Motion.medium,
            curve: Motion.curve,
            child: _visibility != DocumentVisibility.private
                ? const SizedBox(width: double.infinity)
                : Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: document.invitationCode == null
                        ? Text(
                            'Un code d’accès sera créé à l’enregistrement.',
                            style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                          )
                        : Panel(
                            color: colors.surface,
                            padding: const EdgeInsets.fromLTRB(16, 10, 8, 10),
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        'Code d’accès',
                                        style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                                      ),
                                      Text(
                                        document.invitationCode!,
                                        style: context.text.titleLarge?.copyWith(letterSpacing: 4),
                                      ),
                                    ],
                                  ),
                                ),
                                IconButton(
                                  tooltip: 'Copier',
                                  onPressed: () async {
                                    await Clipboard.setData(ClipboardData(text: document.invitationCode!));
                                    if (context.mounted) showMessage(context, 'Code copié');
                                  },
                                  icon: const Icon(Icons.copy_rounded),
                                ),
                              ],
                            ),
                          ),
                  ),
          ),
          if (_visibility != DocumentVisibility.personal)
            SwitchListTile(
              contentPadding: EdgeInsets.zero,
              value: _downloadable,
              onChanged: (value) => setState(() => _downloadable = value),
              title: const Text('Autoriser le téléchargement'),
            ),
          const SizedBox(height: 28),
          FilledButton(
            onPressed: _busy ? null : _save,
            child: _busy
                ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.4))
                : const Text('Enregistrer les modifications'),
          ),
          const SizedBox(height: 36),
          Panel(
            color: colors.destructive.withValues(alpha: .05),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Supprimer le document', style: context.text.titleSmall?.copyWith(color: colors.destructive)),
                const SizedBox(height: 4),
                Text(
                  'Il disparaît de la bibliothèque et des profils. Les liens partagés ne fonctionneront plus.',
                  style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: _busy ? null : _delete,
                  style: OutlinedButton.styleFrom(
                    foregroundColor: colors.destructive,
                    side: BorderSide(color: colors.destructive.withValues(alpha: .4)),
                  ),
                  icon: const Icon(Icons.delete_outline_rounded, size: 20),
                  label: const Text('Supprimer'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
