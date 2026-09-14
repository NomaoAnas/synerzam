import 'dart:math';

import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/utils/youtube.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';

/// Code d'accès d'un document privé : huit caractères faciles à dicter.
String generateInvitationCode([Random? random]) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  final generator = random ?? Random.secure();
  return List.generate(8, (_) => alphabet[generator.nextInt(alphabet.length)]).join();
}

/// Un ouvrage (livre, dictionnaire, roman…) est souvent protégé par le droit
/// d'auteur : pour le diffuser, public ou sur code, la personne qui le dépose
/// doit déclarer en avoir le droit. Dans sa bibliothèque personnelle, non.
bool needsSharingRights(DocumentKind kind, DocumentVisibility visibility) =>
    kind == DocumentKind.book && visibility != DocumentVisibility.personal;

const sharingRightsMissing = ValidationFailure(
  'Confirmez que vous avez le droit de partager cet ouvrage, ou gardez-le dans votre bibliothèque personnelle',
);

/// Publication d'un document.
///
/// Le déroulé est une règle métier, pas un détail technique : on envoie les
/// fichiers, on tire une vignette de la première page d'un PDF, on enregistre
/// le document, puis sa correction si elle est fournie à part. Chaque outil
/// (stockage, rendu, base) est un contrat : on peut en changer sans toucher
/// à cette séquence.
class PublishDocument {
  const PublishDocument(this._publications, this._storage, this._thumbnails);

  final PublicationRepository _publications;
  final FileStorage _storage;
  final ThumbnailGenerator _thumbnails;

  Future<String> call(
    PublicationDraft draft,
    DocumentAuthor author, {
    void Function(PublishProgress progress)? onProgress,
  }) async {
    _validate(draft);

    final correction = draft.kind.supportsCorrection ? draft.correction : null;
    final separateCorrection = correction != null && !correction.includedInDocument && !correction.isEmpty;
    final uploads = draft.files.length + (separateCorrection ? correction.files.length : 0);
    var done = 0;

    void report(String label, [double partial = 0]) {
      final total = uploads == 0 ? 1 : uploads;
      onProgress?.call(PublishProgress(label, ((done + partial) / (total + 1)).clamp(0, 1)));
    }

    Future<List<MediaItem>> send(List<LocalFile> files, List<String> links, String prefix) async {
      final media = <MediaItem>[];
      for (final file in files) {
        report('Envoi de « ${file.name} »');
        final stored = await _storage.upload(file, onProgress: (fraction) => report('Envoi de « ${file.name} »', fraction));
        done += 1;
        media.add(MediaItem(
          id: '${prefix}_upload_${stored.id}',
          source: MediaSource.upload,
          url: stored.url,
          name: file.name,
          format: file.isPdf ? DocumentFormat.pdf : draft.format,
        ));
      }
      for (final (index, link) in links.indexed) {
        final youtube = isYoutubeUrl(link);
        media.add(MediaItem(
          id: '${prefix}_${youtube ? 'youtube' : 'link'}_${DateTime.now().millisecondsSinceEpoch}_$index',
          source: youtube ? MediaSource.youtube : MediaSource.externalLink,
          url: link,
          name: youtube ? 'Vidéo YouTube ${index + 1}' : 'Lien externe ${index + 1}',
          format: youtube ? DocumentFormat.video : DocumentFormat.link,
        ));
      }
      return media;
    }

    final media = await send(draft.files, draft.links, 'doc');

    // La vignette est un agrément : son échec n'empêche pas la publication.
    String? thumbnailUrl;
    final pdf = draft.files.where((file) => file.isPdf).firstOrNull;
    if (pdf != null) {
      report('Préparation de la vignette');
      try {
        final page = await _thumbnails.firstPage(pdf);
        if (page != null) thumbnailUrl = (await _storage.upload(page)).url;
      } catch (_) {
        thumbnailUrl = null;
      }
    }

    report('Enregistrement');
    final isPrivate = draft.visibility == DocumentVisibility.private;
    final id = await _publications.createDocument(NewDocument(
      kind: draft.kind,
      title: draft.title.trim(),
      description: draft.description.trim(),
      discipline: draft.discipline,
      format: draft.format,
      media: media,
      visibility: draft.visibility,
      invitationCode: isPrivate ? (draft.invitationCode ?? generateInvitationCode()) : null,
      isDownloadable: draft.isDownloadable,
      author: author,
      thumbnailUrl: thumbnailUrl,
      exam: draft.kind == DocumentKind.exam ? draft.exam : null,
      book: draft.kind == DocumentKind.book ? draft.book : null,
      rightsConfirmed: draft.kind == DocumentKind.book && draft.rightsConfirmed,
      hasCorrection: correction != null && !correction.isEmpty,
      correctionIncluded: correction?.includedInDocument ?? false,
    ));

    if (separateCorrection) {
      final correctionMedia = await send(correction.files, correction.links, 'correction');
      final word = draft.kind == DocumentKind.exam ? 'Corrigé' : 'Correction';
      await _publications.attachCorrection(
        id,
        NewCorrection(
          title: '$word - ${draft.title.trim()}',
          description: draft.kind == DocumentKind.exam ? 'Corrigé du sujet' : "Correction de l'exercice",
          discipline: draft.discipline,
          format: draft.format,
          media: correctionMedia,
          authorId: author.id,
          // La correction d'un document personnel reste personnelle, comme lui.
          visibility: draft.visibility == DocumentVisibility.personal
              ? DocumentVisibility.personal
              : DocumentVisibility.public,
        ),
      );
    }

    onProgress?.call(const PublishProgress('Publié', 1));
    return id;
  }

  void _validate(PublicationDraft draft) {
    if (draft.title.trim().length < 3) {
      throw const ValidationFailure('Le titre doit contenir au moins 3 caractères');
    }
    if (draft.files.isEmpty && draft.links.isEmpty) {
      throw const ValidationFailure('Ajoutez au moins un fichier ou un lien');
    }
    if (draft.kind == DocumentKind.exam && draft.exam == null) {
      throw const ValidationFailure("Précisez l'épreuve et l'année du sujet");
    }
    if (draft.kind == DocumentKind.book && draft.book == null) {
      throw const ValidationFailure("Précisez le type d'ouvrage");
    }
    if (!draft.kind.supportsCorrection && draft.correction != null) {
      throw ValidationFailure(
        draft.kind == DocumentKind.book ? "Un ouvrage n'a pas de correction" : "Un cours n'a pas de correction",
      );
    }
    if (needsSharingRights(draft.kind, draft.visibility) && !draft.rightsConfirmed) {
      throw sharingRightsMissing;
    }
  }
}
