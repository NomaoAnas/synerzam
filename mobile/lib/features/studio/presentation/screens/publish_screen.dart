import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/utils/formatters.dart';
import 'package:synerzam/core/utils/youtube.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/usecases/publish_document.dart';
import 'package:synerzam/features/studio/presentation/widgets/book_fields.dart';
import 'package:synerzam/features/studio/presentation/widgets/exam_fields.dart';
import 'package:synerzam/features/studio/presentation/widgets/visibility_picker.dart';
import 'package:synerzam/core/i18n/i18n.dart';

enum _CorrectionMode { none, included, separate }

/// Formats acceptés à l'envoi : PDF, images, audio et documents. Pas de vidéo,
/// trop lourde à stocker et à télécharger : elle se partage par un lien YouTube.
const acceptedExtensions = [
  'pdf',
  'jpg', 'jpeg', 'png', 'webp', 'gif',
  'mp3', 'm4a', 'wav', 'ogg',
  'doc', 'docx', 'odt', 'rtf', 'txt',
  'ppt', 'pptx', 'odp',
  'xls', 'xlsx', 'ods',
];

const _videoExtensions = {'mp4', 'mov', 'webm', 'mkv', 'avi', '3gp', 'm4v'};

/// Publication d'un cours, d'un exercice, d'un sujet ou d'un ouvrage.
class PublishScreen extends ConsumerStatefulWidget {
  const PublishScreen({super.key, required this.kind});

  final DocumentKind kind;

  @override
  ConsumerState<PublishScreen> createState() => _PublishScreenState();
}

class _PublishScreenState extends ConsumerState<PublishScreen> {
  final _form = GlobalKey<FormState>();
  final _title = TextEditingController();
  final _description = TextEditingController();
  final _link = TextEditingController();
  final _correctionLink = TextEditingController();
  final _track = TextEditingController();
  final _bookAuthor = TextEditingController();
  final _publisher = TextEditingController();

  final _files = <LocalFile>[];
  final _links = <String>[];
  final _correctionFiles = <LocalFile>[];
  final _correctionLinks = <String>[];

  Discipline? _discipline;
  DocumentFormat? _chosenFormat;
  ExamType _examType = ExamType.devoir;
  int _year = DateTime.now().year;
  String? _session;
  BookType? _bookType;
  int? _bookYear;
  _CorrectionMode _correction = _CorrectionMode.none;

  DocumentVisibility _visibility = DocumentVisibility.public;
  bool _rightsConfirmed = false;
  bool _downloadable = true;
  bool _submitted = false;
  PublishProgress? _progress;

  bool get _isExam => widget.kind == DocumentKind.exam;
  bool get _isBook => widget.kind == DocumentKind.book;
  bool get _supportsCorrection => widget.kind.supportsCorrection;
  bool get _needsRights => needsSharingRights(widget.kind);

  @override
  void dispose() {
    for (final controller in [_title, _description, _link, _correctionLink, _track, _bookAuthor, _publisher]) {
      controller.dispose();
    }
    super.dispose();
  }

  /// Format déduit du premier fichier, ou des liens.
  DocumentFormat get _detectedFormat {
    final first = _files.firstOrNull;
    if (first != null) {
      return switch (first.extension) {
        'pdf' => DocumentFormat.pdf,
        'jpg' || 'jpeg' || 'png' || 'webp' || 'gif' => DocumentFormat.image,
        'mp3' || 'm4a' || 'wav' || 'ogg' => DocumentFormat.audio,
        _ => DocumentFormat.document,
      };
    }
    if (_links.any(isYoutubeUrl)) return DocumentFormat.video;
    if (_links.isNotEmpty) return DocumentFormat.link;
    return DocumentFormat.pdf;
  }

  DocumentFormat get _format => _chosenFormat ?? _detectedFormat;

  Future<void> _pick(List<LocalFile> target) async {
    try {
      final files = await ref.read(documentPickerProvider).pick(extensions: acceptedExtensions);
      // Certains téléphones ignorent le filtre du sélecteur : on vérifie encore.
      final accepted = files.where((file) => !_videoExtensions.contains(file.extension)).toList();
      if (accepted.length < files.length && mounted) {
        showMessage(context, t('Les vidéos ne sont pas acceptées : partagez-les avec un lien YouTube.'), isError: true);
      }
      if (accepted.isNotEmpty) setState(() => target.addAll(accepted));
    } catch (error) {
      if (mounted) showError(context, error);
    }
  }

  void _addLink(TextEditingController controller, List<String> target) {
    final value = controller.text.trim();
    final uri = Uri.tryParse(value);
    if (uri == null || !(uri.isScheme('http') || uri.isScheme('https')) || uri.host.isEmpty) {
      showMessage(context, 'Saisissez une adresse complète, commençant par https://', isError: true);
      return;
    }
    setState(() {
      target.add(value);
      controller.clear();
    });
  }

  String? _problem() {
    if (_files.isEmpty && _links.isEmpty) return t('Ajoutez au moins un fichier ou un lien');
    if (_discipline == null) return t('Choisissez une matière');
    if (_isBook && _bookType == null) return t('Choisissez le type d’ouvrage');
    if (_supportsCorrection &&
        _correction == _CorrectionMode.separate &&
        _correctionFiles.isEmpty &&
        _correctionLinks.isEmpty) {
      return t('Ajoutez le fichier ou le lien de la correction');
    }
    if (_needsRights && !_rightsConfirmed) {
      return t('Cochez « J’ai le droit de partager cet ouvrage »');
    }
    return null;
  }

  Future<void> _publish() async {
    setState(() => _submitted = true);
    final formValid = _form.currentState?.validate() ?? false;
    final problem = _problem();
    if (!formValid || problem != null) {
      if (problem != null) showMessage(context, problem, isError: true);
      return;
    }
    final user = ref.read(currentUserProvider);
    if (user == null) return;

    final visibility = _visibility;
    final code = visibility == DocumentVisibility.private ? generateInvitationCode() : null;
    final track = _track.text.trim();
    final bookAuthor = _bookAuthor.text.trim();
    final publisher = _publisher.text.trim();
    final draft = PublicationDraft(
      kind: widget.kind,
      title: _title.text,
      description: _description.text,
      discipline: _discipline!,
      format: _format,
      files: List.of(_files),
      links: List.of(_links),
      visibility: visibility,
      invitationCode: code,
      isDownloadable: _downloadable,
      exam: _isExam ? ExamInfo(type: _examType, year: _year, session: _session, track: track.isEmpty ? null : track) : null,
      book: _isBook
          ? BookInfo(
              type: _bookType!,
              author: bookAuthor.isEmpty ? null : bookAuthor,
              publisher: publisher.isEmpty ? null : publisher,
              year: _bookYear,
            )
          : null,
      rightsConfirmed: _isBook && _rightsConfirmed,
      correction: !_supportsCorrection
          ? null
          : switch (_correction) {
              _CorrectionMode.none => null,
              _CorrectionMode.included => const CorrectionDraft(includedInDocument: true),
              _CorrectionMode.separate =>
                CorrectionDraft(files: List.of(_correctionFiles), links: List.of(_correctionLinks)),
            },
    );

    if (!mounted) return;
    FocusScope.of(context).unfocus();
    setState(() => _progress = PublishProgress(t('Préparation'), 0));
    try {
      await ref.read(publishDocumentProvider).call(
            draft,
            DocumentAuthor(id: user.id, name: user.fullName, avatarUrl: user.avatarUrl),
            onProgress: (progress) {
              if (mounted) setState(() => _progress = progress);
            },
          );
      if (!mounted) return;
      await _showPublished(visibility, code);
      if (mounted) context.pop(true);
    } catch (error) {
      if (!mounted) return;
      setState(() => _progress = null);
      showError(context, error);
    }
  }

  Future<void> _showPublished(DocumentVisibility visibility, String? code) => showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (context) {
          final colors = context.colors;
          return AlertDialog(
            icon: Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(color: colors.success.withValues(alpha: .12), shape: BoxShape.circle),
              child: Icon(
                Icons.check_rounded,
                color: colors.success,
                size: 30,
              ),
            ),
            title: Text(
              t('Document publié'),
              textAlign: TextAlign.center,
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  switch (visibility) {
                    DocumentVisibility.public => t('Il est désormais visible dans la bibliothèque SynerZam.'),
                    DocumentVisibility.private =>
                      t('Il n’apparaît dans aucune liste : partagez ce code d’accès avec vos élèves.'),
                  },
                  textAlign: TextAlign.center,
                  style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground),
                ),
                if (code != null) ...[
                  const SizedBox(height: 18),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
                    decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(Radii.md)),
                    child: SelectableText(code, style: context.text.headlineSmall?.copyWith(letterSpacing: 5)),
                  ),
                  const SizedBox(height: 6),
                  AppButton.ghost(
                    label: t('Copier le code'),
                    icon: Icons.copy_rounded,
                    size: AppButtonSize.small,
                    onPressed: () async {
                      await Clipboard.setData(ClipboardData(text: code));
                      if (context.mounted) showMessage(context, t('Code copié'));
                    },
                  ),
                ],
              ],
            ),
            actions: [
              SizedBox(
                width: double.infinity,
                child: AppButton(label: t('Terminé'), expand: true, onPressed: () => Navigator.pop(context)),
              ),
            ],
          );
        },
      );

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final title = switch (widget.kind) {
      DocumentKind.course => t('Nouveau cours'),
      DocumentKind.exercise => t('Nouvel exercice'),
      DocumentKind.exam => t('Nouveau sujet'),
      DocumentKind.book => t('Nouvel ouvrage'),
    };
    var step = 0;

    return PopScope(
      canPop: _progress == null,
      child: Stack(
        children: [
          Scaffold(
            appBar: AppBar(
              leading: Center(
                child: AppIconButton(tooltip: t('Fermer'), icon: Icons.close_rounded, onPressed: () => context.pop()),
              ),
              title: Text(title),
            ),
            body: Form(
              key: _form,
              autovalidateMode: _submitted ? AutovalidateMode.onUserInteraction : AutovalidateMode.disabled,
              child: ListView(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
                keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                children: [
                  FormStepHeader(
                    number: ++step,
                    title: t('Contenu'),
                    subtitle: t('PDF, images, audio ou documents, et liens (YouTube, Drive…)'),
                  ),
                  _FilesEditor(
                    files: _files,
                    links: _links,
                    linkController: _link,
                    onPick: () => _pick(_files),
                    onAddLink: () => _addLink(_link, _links),
                    onRemoveFile: (file) => setState(() => _files.remove(file)),
                    onRemoveLink: (link) => setState(() => _links.remove(link)),
                    highlight: _submitted && _files.isEmpty && _links.isEmpty,
                  ),
                  const SizedBox(height: 32),
                  FormStepHeader(number: ++step, title: t('Informations')),
                  TextFormField(
                    controller: _title,
                    textCapitalization: TextCapitalization.sentences,
                    maxLength: 140,
                    decoration: InputDecoration(
                      labelText: t('Titre'),
                      hintText: switch (widget.kind) {
                        DocumentKind.exam => t('Devoir de mathématiques, 1er trimestre'),
                        DocumentKind.book => t('Dictionnaire des synonymes'),
                        _ => t('Les fonctions dérivées'),
                      },
                    ),
                    validator: (value) => (value ?? '').trim().length < 3 ? t('Au moins 3 caractères') : null,
                  ),
                  const SizedBox(height: 4),
                  TextFormField(
                    controller: _description,
                    textCapitalization: TextCapitalization.sentences,
                    minLines: 3,
                    maxLines: 6,
                    decoration: InputDecoration(
                      labelText: t('Description (facultatif)'),
                      hintText: _isBook ? t('Édition, niveau, chapitres utiles…') : t('Niveau, chapitres abordés, conseils…'),
                      alignLabelWithHint: true,
                    ),
                  ),
                  const SizedBox(height: 20),
                  _Label(t('MATIÈRE'), error: _submitted && _discipline == null ? t('Choisissez une matière') : null),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      for (final discipline in Discipline.values)
                        ToggleChip(
                          icon: discipline.icon,
                          iconColor: discipline.colorFor(Theme.of(context).brightness),
                          label: discipline.label,
                          selected: _discipline == discipline,
                          onTap: () => setState(() => _discipline = discipline),
                        ),
                    ],
                  ),
                  const SizedBox(height: 20),
                  _Label(t('FORMAT'), hint: _chosenFormat == null ? t('détecté automatiquement') : null),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: [
                      // « Vidéo » ne désigne plus qu'un lien YouTube : proposé seulement dans ce cas.
                      for (final format in DocumentFormat.values)
                        if (format != DocumentFormat.video || _format == DocumentFormat.video)
                          ToggleChip(
                            icon: format.icon,
                            label: format.label,
                            selected: _format == format,
                            onTap: () => setState(() => _chosenFormat = format),
                          ),
                    ],
                  ),
                  if (_isExam) ...[
                    const SizedBox(height: 32),
                    FormStepHeader(number: ++step, title: t('L’épreuve'), subtitle: t('Pour retrouver le sujet par type et par année')),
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
                  if (_isBook) ...[
                    const SizedBox(height: 32),
                    FormStepHeader(number: ++step, title: t('L’ouvrage'), subtitle: t('Pour le retrouver par type, auteur et édition')),
                    BookFields(
                      type: _bookType,
                      onTypeChanged: (value) => setState(() => _bookType = value),
                      author: _bookAuthor,
                      publisher: _publisher,
                      year: _bookYear,
                      onYearChanged: (value) => setState(() => _bookYear = value),
                      showTypeError: _submitted && _bookType == null,
                    ),
                  ],
                  if (_supportsCorrection) ...[
                    const SizedBox(height: 32),
                    FormStepHeader(number: ++step, title: _isExam ? t('Corrigé') : t('Correction')),
                    for (final (mode, label, detail) in [
                      (_CorrectionMode.none, t('Pas de correction'), t('Vous pourrez l’ajouter plus tard depuis le site.')),
                      (_CorrectionMode.included, t('Incluse dans le document'), t('La correction suit l’énoncé dans le même fichier.')),
                      (_CorrectionMode.separate, t('Fichier à part'), t('Envoyez la correction séparément.')),
                    ])
                      _OptionTile(
                        label: label,
                        detail: detail,
                        selected: _correction == mode,
                        onTap: () => setState(() => _correction = mode),
                      ),
                    AnimatedSize(
                      duration: Motion.medium,
                      curve: Motion.curve,
                      child: _correction != _CorrectionMode.separate
                          ? const SizedBox(width: double.infinity)
                          : Padding(
                              padding: const EdgeInsets.only(top: 12),
                              child: _FilesEditor(
                                files: _correctionFiles,
                                links: _correctionLinks,
                                linkController: _correctionLink,
                                onPick: () => _pick(_correctionFiles),
                                onAddLink: () => _addLink(_correctionLink, _correctionLinks),
                                onRemoveFile: (file) => setState(() => _correctionFiles.remove(file)),
                                onRemoveLink: (link) => setState(() => _correctionLinks.remove(link)),
                                highlight: _submitted && _correctionFiles.isEmpty && _correctionLinks.isEmpty,
                              ),
                            ),
                    ),
                  ],
                  const SizedBox(height: 32),
                  FormStepHeader(
                    number: ++step,
                    title: t('Diffusion'),
                    subtitle: _isBook
                        ? t('Un ouvrage protégé par le droit d’auteur se garde pour soi')
                        : t('Vous pourrez la changer à tout moment'),
                  ),
                  VisibilityPicker(value: _visibility, onChanged: (value) => setState(() => _visibility = value)),
                  AnimatedSize(
                    duration: Motion.medium,
                    curve: Motion.curve,
                    child: !_needsRights
                        ? const SizedBox(width: double.infinity)
                        : Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: SharingRightsCheck(
                              value: _rightsConfirmed,
                              onChanged: (value) => setState(() => _rightsConfirmed = value),
                              highlight: _submitted,
                            ),
                          ),
                  ),
                  _SwitchRow(
                      title: t('Autoriser le téléchargement'),
                      detail: t('Sinon, le document se consulte uniquement en ligne.'),
                      value: _downloadable,
                      onChanged: (value) => setState(() => _downloadable = value),
                    ),
                ],
              ),
            ),
            bottomNavigationBar: DecoratedBox(
              decoration: BoxDecoration(border: Border(top: BorderSide(color: colors.border))),
              child: SafeArea(
                top: false,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                  child: AppButton(
                    label: t('Publier'),
                    icon: Icons.publish_rounded,
                    trailingIcon: Icons.arrow_forward_rounded,
                    expand: true,
                    loading: _progress != null,
                    onPressed: _publish,
                  ),
                ),
              ),
            ),
          ),
          if (_progress != null) _ProgressOverlay(progress: _progress!),
        ],
      ),
    );
  }
}

class _FilesEditor extends StatelessWidget {
  const _FilesEditor({
    required this.files,
    required this.links,
    required this.linkController,
    required this.onPick,
    required this.onAddLink,
    required this.onRemoveFile,
    required this.onRemoveLink,
    this.highlight = false,
  });

  final List<LocalFile> files;
  final List<String> links;
  final TextEditingController linkController;
  final VoidCallback onPick;
  final VoidCallback onAddLink;
  final ValueChanged<LocalFile> onRemoveFile;
  final ValueChanged<String> onRemoveLink;
  final bool highlight;

  static IconData _iconFor(LocalFile file) => switch (file.extension) {
        'pdf' => Icons.picture_as_pdf_outlined,
        'jpg' || 'jpeg' || 'png' || 'webp' || 'gif' => Icons.image_outlined,
        'mp3' || 'm4a' || 'wav' || 'ogg' => Icons.graphic_eq_rounded,
        _ => Icons.description_outlined,
      };

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Pressable(
          onTap: onPick,
          scale: .97,
          semanticLabel: t('Choisir des fichiers'),
          builder: (context, pressed) => AnimatedContainer(
            duration: Motion.quick,
            decoration: BoxDecoration(
              color: pressed ? colors.primarySoft : colors.surface,
              borderRadius: BorderRadius.circular(Radii.xl),
              border: Border.all(
                color: highlight ? colors.destructive : (pressed ? colors.primary : colors.input),
                width: highlight || pressed ? 1.4 : 1,
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 16),
              child: Column(
                children: [
                  // La pastille monte d'un cran sous le doigt : « déposer ici ».
                  AnimatedSlide(
                    duration: Motion.quick,
                    curve: Motion.curve,
                    offset: Offset(0, pressed ? -.12 : 0),
                    child: Container(
                      width: 52,
                      height: 52,
                      decoration: BoxDecoration(color: colors.primary, shape: BoxShape.circle),
                      child: Icon(Icons.upload_rounded, size: 26, color: Theme.of(context).colorScheme.onPrimary),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(files.isEmpty ? t('Choisir des fichiers') : t('Ajouter d’autres fichiers'), style: context.text.titleSmall),
                  const SizedBox(height: 2),
                  Text(
                    t('PDF, images, audio, Word, PowerPoint… · la première page d’un PDF sert de vignette'),
                    textAlign: TextAlign.center,
                    style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ],
              ),
            ),
          ),
        ),
        for (final file in files)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: _ItemRow(
              icon: _iconFor(file),
              title: file.name,
              subtitle: formatFileSize(file.size),
              onRemove: () => onRemoveFile(file),
            ),
          ),
        const SizedBox(height: 12),
        TextField(
          controller: linkController,
          keyboardType: TextInputType.url,
          autocorrect: false,
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => onAddLink(),
          decoration: InputDecoration(
            hintText: t('Coller un lien (YouTube, Drive…)'),
            prefixIcon: const Icon(Icons.link_rounded),
            suffixIcon: Padding(
              padding: const EdgeInsets.only(right: 4),
              child: AppIconButton(tooltip: t('Ajouter le lien'), size: 40, onPressed: onAddLink, icon: Icons.add_rounded),
            ),
          ),
        ),
        for (final link in links)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: _ItemRow(
              icon: isYoutubeUrl(link) ? Icons.smart_display_outlined : Icons.link_rounded,
              title: link,
              subtitle: isYoutubeUrl(link) ? t('Vidéo YouTube') : t('Lien externe'),
              onRemove: () => onRemoveLink(link),
            ),
          ),
      ],
    );
  }
}

class _ItemRow extends StatelessWidget {
  const _ItemRow({required this.icon, required this.title, required this.subtitle, required this.onRemove});

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onRemove;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 8, 4, 8),
      decoration: BoxDecoration(
        color: colors.card,
        borderRadius: BorderRadius.circular(Radii.md),
        border: Border.all(color: colors.border),
      ),
      child: Row(
        children: [
          Icon(icon, color: colors.foreground, size: 22),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: context.text.titleSmall),
                Text(subtitle, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
              ],
            ),
          ),
          AppIconButton(tooltip: t('Retirer'), size: 38, onPressed: onRemove, icon: Icons.close_rounded),
        ],
      ),
    );
  }
}

class _Label extends StatelessWidget {
  const _Label(this.text, {this.hint, this.error});

  final String text;
  final String? hint;
  final String? error;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Text(text, style: context.text.labelSmall?.copyWith(color: colors.mutedForeground)),
          if (hint != null) ...[
            const SizedBox(width: 8),
            Text('· $hint', style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
          ],
          if (error != null) ...[
            const SizedBox(width: 8),
            Text(error!, style: context.text.bodySmall?.copyWith(color: colors.destructive)),
          ],
        ],
      ),
    );
  }
}

class _OptionTile extends StatelessWidget {
  const _OptionTile({required this.label, required this.detail, required this.selected, required this.onTap});

  final String label;
  final String detail;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) =>
      SelectableRow(title: label, detail: detail, selected: selected, onTap: onTap);
}

class _SwitchRow extends StatelessWidget {
  const _SwitchRow({required this.title, required this.detail, required this.value, required this.onChanged});

  final String title;
  final String detail;
  final bool value;
  final ValueChanged<bool> onChanged;

  @override
  Widget build(BuildContext context) => SwitchListTile(
        contentPadding: EdgeInsets.zero,
        value: value,
        onChanged: onChanged,
        title: Text(title, style: context.text.titleSmall),
        subtitle: Text(detail, style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground)),
      );
}

/// Envoi en cours : l'étape, et une barre qui avance.
class _ProgressOverlay extends StatelessWidget {
  const _ProgressOverlay({required this.progress});

  final PublishProgress progress;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Positioned.fill(
      child: AbsorbPointer(
        child: ColoredBox(
          color: Colors.black.withValues(alpha: .45),
          child: Center(
            child: Material(
              color: colors.background,
              borderRadius: BorderRadius.circular(Radii.xl),
              child: Container(
                width: 300,
                padding: const EdgeInsets.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t('Publication en cours'), style: context.text.titleMedium),
                    const SizedBox(height: 4),
                    Text(
                      progress.label,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
                    ),
                    const SizedBox(height: 18),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(999),
                      child: TweenAnimationBuilder<double>(
                        tween: Tween(end: progress.fraction),
                        duration: Motion.medium,
                        builder: (context, value, _) => LinearProgressIndicator(value: value, minHeight: 6),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      '${(progress.fraction * 100).round()} %',
                      style: context.text.labelMedium?.copyWith(color: colors.mutedForeground),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
