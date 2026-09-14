import 'package:synerzam/core/utils/youtube.dart';
import 'package:synerzam/features/library/domain/entities/classification.dart';

export 'package:synerzam/features/library/domain/entities/classification.dart';

enum MediaSource { upload, externalLink, youtube }

/// Un fichier ou un lien rattaché à un document.
class MediaItem {
  const MediaItem({required this.id, required this.source, required this.url, required this.name, this.format});

  final String id;
  final MediaSource source;
  final String url;
  final String name;
  final DocumentFormat? format;

  bool get isPdf => format == DocumentFormat.pdf || name.toLowerCase().endsWith('.pdf');
  bool get isImage => format == DocumentFormat.image;
  bool get isVideo => format == DocumentFormat.video && source == MediaSource.upload;
  bool get isYoutube => source == MediaSource.youtube || isYoutubeUrl(url);
}

class DocumentAuthor {
  const DocumentAuthor({required this.id, required this.name, this.avatarUrl});

  final String id;
  final String name;
  final String? avatarUrl;
}

enum ThumbnailKind { page, image, video }

class DocumentThumbnail {
  const DocumentThumbnail(this.url, this.kind);

  final String url;
  final ThumbnailKind kind;
}

/// Un document du fonds : cours, exercice, sujet ou ouvrage.
class LibraryDocument {
  const LibraryDocument({
    required this.id,
    required this.kind,
    required this.title,
    required this.description,
    required this.discipline,
    required this.format,
    required this.visibility,
    required this.media,
    required this.isDownloadable,
    required this.author,
    required this.publishedAt,
    this.invitationCode,
    this.thumbnailUrl,
    this.updatedAt,
    this.hasCorrection = false,
    this.correctionIncluded = false,
    this.correctionId,
    this.exam,
    this.book,
    this.rightsConfirmed = false,
  });

  final String id;
  final DocumentKind kind;
  final String title;
  final String description;
  final Discipline discipline;
  final DocumentFormat format;
  final DocumentVisibility visibility;
  final String? invitationCode;
  final List<MediaItem> media;
  final bool isDownloadable;

  /// Première page générée au dépôt.
  final String? thumbnailUrl;
  final DocumentAuthor author;
  final DateTime publishedAt;
  final DateTime? updatedAt;

  /// Exercices et sujets.
  final bool hasCorrection;
  final bool correctionIncluded;
  final String? correctionId;

  /// Sujets seulement.
  final ExamInfo? exam;

  /// Ouvrages seulement.
  final BookInfo? book;

  /// Ouvrages : la personne qui le dépose a déclaré avoir le droit de le partager.
  final bool rightsConfirmed;

  bool get isPrivate => visibility == DocumentVisibility.private;
  bool get isPersonal => visibility == DocumentVisibility.personal;
  bool get isExam => kind == DocumentKind.exam;
  bool get isCourse => kind == DocumentKind.course;
  bool get isBook => kind == DocumentKind.book;
  bool get supportsCorrection => kind.supportsCorrection;

  /// Cours et ouvrages partagent une collection ; exercices et sujets une autre.
  bool get _storedWithCourses => kind == DocumentKind.course || kind == DocumentKind.book;

  /// Meilleure vignette disponible, sans aucun calcul : la première page
  /// générée au dépôt, sinon une image jointe, sinon la miniature YouTube.
  DocumentThumbnail? get thumbnail {
    final page = thumbnailUrl;
    if (page != null && page.isNotEmpty) return DocumentThumbnail(page, ThumbnailKind.page);

    for (final item in media) {
      if (item.isImage) return DocumentThumbnail(item.url, ThumbnailKind.image);
    }
    for (final item in media) {
      final video = youtubeThumbnailUrl(item.url);
      if (video != null) return DocumentThumbnail(video, ThumbnailKind.video);
    }
    return null;
  }

  /// Premier fichier téléversé : c'est lui que l'on télécharge.
  MediaItem? get primaryFile => media.where((item) => item.source == MediaSource.upload).firstOrNull;

  /// Deux lectures du même document désignent la même entité.
  @override
  bool operator ==(Object other) =>
      other is LibraryDocument && other.id == id && other._storedWithCourses == _storedWithCourses;

  @override
  int get hashCode => Object.hash(id, _storedWithCourses);
}

/// Correction d'un exercice ou corrigé d'un sujet, fourni à part.
class Correction {
  const Correction({
    required this.id,
    required this.title,
    required this.description,
    required this.media,
    required this.isDownloadable,
  });

  final String id;
  final String title;
  final String description;
  final List<MediaItem> media;
  final bool isDownloadable;
}

/// Compteurs d'un document.
class DocumentStats {
  const DocumentStats({this.views = 0, this.downloads = 0, this.likes = 0, this.likedBy = const {}});

  static const empty = DocumentStats();

  final int views;
  final int downloads;
  final int likes;
  final Set<String> likedBy;

  bool isLikedBy(String? userId) => userId != null && likedBy.contains(userId);

  DocumentStats copyWith({int? views, int? downloads, int? likes, Set<String>? likedBy}) => DocumentStats(
        views: views ?? this.views,
        downloads: downloads ?? this.downloads,
        likes: likes ?? this.likes,
        likedBy: likedBy ?? this.likedBy,
      );
}
