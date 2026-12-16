import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:synerzam/core/utils/youtube.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Conversion entre les documents Firestore et les entités du domaine.
///
/// Les noms de champs sont ceux du site : l'application et le site lisent et
/// écrivent exactement les mêmes documents. C'est ici, et seulement ici, que
/// vit la forme des données en base.
class DocumentMapper {
  const DocumentMapper._();

  static const courses = 'courses';
  static const exercises = 'exercises';
  static const corrections = 'exercise_corrections';

  /// Cours et ouvrages vont dans `courses`, exercices et sujets dans `exercises`.
  static String collectionFor(DocumentKind kind) =>
      kind == DocumentKind.course || kind == DocumentKind.book ? courses : exercises;

  static LibraryDocument fromFirestore(String collection, String id, Map<String, dynamic> data) {
    final kind = collection == courses
        ? (data['docType'] == 'book' ? DocumentKind.book : DocumentKind.course)
        : (data['docType'] == 'exam' ? DocumentKind.exam : DocumentKind.exercise);

    return LibraryDocument(
      id: id,
      kind: kind,
      title: _string(data['title'], fallback: t('Sans titre')),
      description: _string(data['description']),
      discipline: Discipline.fromValue(data['discipline'] as String?),
      format: DocumentFormat.fromValue(data['typeFile'] as String?),
      visibility: DocumentVisibility.fromValue(data['visibility'] as String?),
      invitationCode: _optional(data['invitationCode']),
      media: mediaFrom(data),
      isDownloadable: data['isDownloadable'] != false,
      thumbnailUrl: _optional(data['mainImageUrl']),
      author: DocumentAuthor(
        id: _string(data['teacherId']),
        name: _string(data['teacherName'], fallback: t('Membre')),
        avatarUrl: _optional(data['teacherAvatar']),
      ),
      publishedAt: _date(data['publishedAt']) ?? _date(data['createdAt']) ?? DateTime.fromMillisecondsSinceEpoch(0),
      updatedAt: _date(data['updatedAt']),
      hasCorrection: data['hasCorrection'] == true,
      correctionIncluded: data['correctionIncluded'] == true,
      correctionId: _optional(data['correctionId']),
      exam: kind == DocumentKind.exam ? examFrom(data['exam']) : null,
      book: kind == DocumentKind.book ? bookFrom(data['book']) : null,
      rightsConfirmed: data['rightsConfirmed'] == true,
    );
  }

  static Correction correctionFromFirestore(String id, Map<String, dynamic> data) => Correction(
        id: id,
        title: _string(data['title'], fallback: t('Correction')),
        description: _string(data['description']),
        media: mediaFrom(data),
        isDownloadable: data['isDownloadable'] != false,
      );

  /// Fichiers et liens d'un document. Les plus anciens rangeaient fichiers,
  /// liens et vidéos dans trois listes séparées : on les réunit.
  static List<MediaItem> mediaFrom(Map<String, dynamic> data) {
    final items = data['mediaItems'];
    if (items is List && items.isNotEmpty) {
      return [
        for (final raw in items)
          if (raw is Map) _mediaItem(Map<String, dynamic>.from(raw)),
      ];
    }

    final format = DocumentFormat.fromValue(data['typeFile'] as String?);
    return [
      for (final (index, url) in _strings(data['mediaUrls']).indexed)
        MediaItem(id: 'file_$index', source: MediaSource.upload, url: url, name: t('Fichier {0}', [index + 1]), format: format),
      for (final (index, url) in _strings(data['externalLinks']).indexed)
        MediaItem(
          id: 'link_$index',
          source: isYoutubeUrl(url) ? MediaSource.youtube : MediaSource.externalLink,
          url: url,
          name: t('Lien externe {0}', [index + 1]),
          format: DocumentFormat.link,
        ),
      for (final (index, url) in _strings(data['youtubeLinks']).indexed)
        MediaItem(
          id: 'youtube_$index',
          source: MediaSource.youtube,
          url: url,
          name: t('Vidéo YouTube {0}', [index + 1]),
          format: DocumentFormat.video,
        ),
    ];
  }

  static MediaItem _mediaItem(Map<String, dynamic> raw) => MediaItem(
        id: _string(raw['id'], fallback: raw['url']?.toString() ?? ''),
        source: switch (raw['sourceType']) {
          'youtube' => MediaSource.youtube,
          'external_link' => MediaSource.externalLink,
          _ => MediaSource.upload,
        },
        url: _string(raw['url']),
        name: _string(raw['name'], fallback: t('Fichier')),
        format: raw['type'] is String ? DocumentFormat.fromValue(raw['type'] as String) : null,
      );

  static ExamInfo? examFrom(Object? raw) {
    if (raw is! Map) return null;
    final year = raw['year'];
    return ExamInfo(
      type: ExamType.fromValue(raw['type'] as String?),
      year: year is int ? year : int.tryParse('$year') ?? 0,
      session: _optional(raw['session']),
      track: _optional(raw['track']),
    );
  }

  /// Un ouvrage sans fiche reste un ouvrage : de type « Autre ».
  static BookInfo bookFrom(Object? raw) {
    if (raw is! Map) return const BookInfo(type: BookType.autre);
    final year = raw['year'];
    return BookInfo(
      type: BookType.fromValue(raw['type'] as String?),
      author: _optional(raw['author']),
      publisher: _optional(raw['publisher']),
      year: year is int ? year : int.tryParse('${year ?? ''}'),
    );
  }

  /* ------------------------------------------------------------------
     Écriture
     ------------------------------------------------------------------ */

  static Map<String, dynamic> mediaToFirestore(MediaItem item) => {
        'id': item.id,
        'sourceType': switch (item.source) {
          MediaSource.upload => 'upload',
          MediaSource.externalLink => 'external_link',
          MediaSource.youtube => 'youtube',
        },
        'url': item.url,
        'name': item.name,
        if (item.format != null) 'type': item.format!.name,
      };

  static Map<String, dynamic> examToFirestore(ExamInfo exam) => {
        'type': exam.type.name,
        'year': exam.year,
        if (exam.session != null && exam.session!.isNotEmpty) 'session': exam.session,
        if (exam.track != null && exam.track!.isNotEmpty) 'track': exam.track,
      };

  static Map<String, dynamic> bookToFirestore(BookInfo book) => {
        'type': book.type.name,
        if (book.author != null && book.author!.trim().isNotEmpty) 'author': book.author!.trim(),
        if (book.publisher != null && book.publisher!.trim().isNotEmpty) 'publisher': book.publisher!.trim(),
        if (book.year != null) 'year': book.year,
      };

  /// Champs communs aux documents et aux corrections, sous la forme du site :
  /// `mediaItems` d'une part, et les trois anciennes listes pour compatibilité.
  static Map<String, dynamic> _mediaFields(List<MediaItem> media) => {
        'mediaItems': [for (final item in media) mediaToFirestore(item)],
        'mediaUrls': [for (final item in media) if (item.source == MediaSource.upload) item.url],
        'externalLinks': [for (final item in media) if (item.source == MediaSource.externalLink) item.url],
        'youtubeLinks': [for (final item in media) if (item.source == MediaSource.youtube) item.url],
      };

  static Map<String, dynamic> newDocumentToFirestore(NewDocument document, {required String id, required String now}) {
    return {
      'id': id,
      'title': document.title,
      'description': document.description,
      'visibility': document.visibility.name,
      if (document.invitationCode != null) 'invitationCode': document.invitationCode,
      'discipline': document.discipline.name,
      'typeFile': document.format.name,
      ..._mediaFields(document.media),
      'isDownloadable': document.isDownloadable,
      'reportCount': 0,
      if (document.thumbnailUrl != null) 'mainImageUrl': document.thumbnailUrl,
      'teacherId': document.author.id,
      'teacherName': document.author.name,
      if (document.author.avatarUrl != null) 'teacherAvatar': document.author.avatarUrl,
      'publishedAt': now,
      'createdAt': now,
      if (document.kind == DocumentKind.book) ...{
        'docType': 'book',
        if (document.book != null) 'book': bookToFirestore(document.book!),
        'rightsConfirmed': document.rightsConfirmed,
      },
      if (document.kind.supportsCorrection) ...{
        'hasCorrection': document.hasCorrection,
        'correctionIncluded': document.correctionIncluded,
        if (document.kind == DocumentKind.exam) 'docType': 'exam',
        if (document.exam != null) 'exam': examToFirestore(document.exam!),
      },
    };
  }

  static Map<String, dynamic> newCorrectionToFirestore(
    NewCorrection correction, {
    required String id,
    required String exerciseId,
    required String now,
  }) =>
      {
        'id': id,
        'exerciseId': exerciseId,
        'title': correction.title,
        'description': correction.description,
        'visibility': correction.visibility.name,
        'discipline': correction.discipline.name,
        'typeFile': correction.format.name,
        ..._mediaFields(correction.media),
        'isDownloadable': true,
        'reportCount': 0,
        'teacherId': correction.authorId,
        'publishedAt': now,
        'createdAt': now,
      };

  /// Un document lu, remis dans la forme de la base : c'est ainsi qu'il est
  /// gardé sur l'appareil pour la lecture hors ligne, puis relu par
  /// [fromFirestore] comme s'il venait du serveur.
  static Map<String, dynamic> toStoredShape(LibraryDocument document) => {
        'title': document.title,
        'description': document.description,
        'discipline': document.discipline.name,
        'typeFile': document.format.name,
        'visibility': document.visibility.name,
        if (document.invitationCode != null) 'invitationCode': document.invitationCode,
        'mediaItems': [for (final item in document.media) mediaToFirestore(item)],
        'isDownloadable': document.isDownloadable,
        if (document.thumbnailUrl != null) 'mainImageUrl': document.thumbnailUrl,
        'teacherId': document.author.id,
        'teacherName': document.author.name,
        if (document.author.avatarUrl != null) 'teacherAvatar': document.author.avatarUrl,
        'publishedAt': document.publishedAt.toUtc().toIso8601String(),
        if (document.updatedAt != null) 'updatedAt': document.updatedAt!.toUtc().toIso8601String(),
        'hasCorrection': document.hasCorrection,
        'correctionIncluded': document.correctionIncluded,
        if (document.correctionId != null) 'correctionId': document.correctionId,
        if (document.kind == DocumentKind.exam) 'docType': 'exam',
        if (document.kind == DocumentKind.book) 'docType': 'book',
        if (document.exam != null) 'exam': examToFirestore(document.exam!),
        if (document.book != null) 'book': bookToFirestore(document.book!),
        'rightsConfirmed': document.rightsConfirmed,
      };

  /// Horodatage au format du site (ISO 8601, UTC).
  static String timestamp() => DateTime.now().toUtc().toIso8601String();

  /* ------------------------------------------------------------------
     Lecture tolérante : les documents anciens n'ont pas tous les champs.
     ------------------------------------------------------------------ */

  static String _string(Object? value, {String fallback = ''}) =>
      value is String && value.trim().isNotEmpty ? value : fallback;

  static String? _optional(Object? value) => value is String && value.trim().isNotEmpty ? value : null;

  static List<String> _strings(Object? value) =>
      value is List ? value.whereType<String>().where((item) => item.isNotEmpty).toList() : const [];

  static DateTime? _date(Object? value) => switch (value) {
        Timestamp() => value.toDate(),
        String() => DateTime.tryParse(value),
        _ => null,
      };
}
