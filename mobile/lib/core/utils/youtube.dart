final _youtubeId = RegExp(r'(?:youtube\.com/(?:watch\?v=|embed/|shorts/)|youtu\.be/)([\w-]{11})');

/// Identifiant d'une vidéo YouTube, quelle que soit la forme de son adresse.
String? youtubeVideoId(String? url) => url == null ? null : _youtubeId.firstMatch(url)?.group(1);

/// Miniature publique d'une vidéo YouTube.
String? youtubeThumbnailUrl(String? url) {
  final id = youtubeVideoId(url);
  return id == null ? null : 'https://i.ytimg.com/vi/$id/hqdefault.jpg';
}

bool isYoutubeUrl(String url) => youtubeVideoId(url) != null;
