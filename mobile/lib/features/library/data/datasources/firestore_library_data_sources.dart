import 'dart:math';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:rabanet/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:rabanet/features/library/data/mappers/document_mapper.dart';
import 'package:rabanet/features/library/domain/entities/library_document.dart';

/// Bibliothèque lue dans Firestore, avec les mêmes requêtes que le site.
///
/// Les listes sont triées par date sans autre condition : Firestore n'exige
/// alors aucun index composite. Les filtres (matière, visibilité…) se font
/// ensuite en mémoire, comme sur le site.
class FirestoreDocumentDataSource implements DocumentRemoteDataSource {
  FirestoreDocumentDataSource(this._db);

  final FirebaseFirestore _db;

  /// Plafond par collection : large devant le fonds actuel.
  static const _libraryLimit = 500;

  @override
  Future<List<LibraryDocument>> fetchLibrary() async {
    final snapshots = await Future.wait([
      _db.collection(DocumentMapper.courses).orderBy('publishedAt', descending: true).limit(_libraryLimit).get(),
      _db.collection(DocumentMapper.exercises).orderBy('publishedAt', descending: true).limit(_libraryLimit).get(),
    ]);
    return [
      for (final doc in snapshots[0].docs) DocumentMapper.fromFirestore(DocumentMapper.courses, doc.id, doc.data()),
      for (final doc in snapshots[1].docs) DocumentMapper.fromFirestore(DocumentMapper.exercises, doc.id, doc.data()),
    ];
  }

  @override
  Future<LibraryDocument?> fetchDocument(DocumentKind kind, String id) async {
    final collection = DocumentMapper.collectionFor(kind);
    final snapshot = await _db.collection(collection).doc(id).get();
    final data = snapshot.data();
    return data == null ? null : DocumentMapper.fromFirestore(collection, snapshot.id, data);
  }

  @override
  Future<Correction?> fetchCorrection(String exerciseId) async {
    final snapshot =
        await _db.collection(DocumentMapper.corrections).where('exerciseId', isEqualTo: exerciseId).limit(1).get();
    if (snapshot.docs.isEmpty) return null;
    final doc = snapshot.docs.first;
    return DocumentMapper.correctionFromFirestore(doc.id, doc.data());
  }

  @override
  Future<List<LibraryDocument>> fetchByAuthor(String authorId) async {
    // Une seule condition d'égalité, sans tri : aucun index requis. On trie ensuite.
    final snapshots = await Future.wait([
      _db.collection(DocumentMapper.courses).where('teacherId', isEqualTo: authorId).get(),
      _db.collection(DocumentMapper.exercises).where('teacherId', isEqualTo: authorId).get(),
    ]);
    return [
      for (final doc in snapshots[0].docs) DocumentMapper.fromFirestore(DocumentMapper.courses, doc.id, doc.data()),
      for (final doc in snapshots[1].docs) DocumentMapper.fromFirestore(DocumentMapper.exercises, doc.id, doc.data()),
    ]..sort((a, b) => b.publishedAt.compareTo(a.publishedAt));
  }

  /// Écrit dans `reports`, la collection prévue par les règles Firestore :
  /// l'auteur du signalement doit être l'utilisateur connecté, et la date un
  /// horodatage serveur.
  @override
  Future<void> createReport({
    required LibraryDocument document,
    required String reporterId,
    required String reporterName,
    required String reason,
  }) =>
      _db.collection('reports').add({
        'reporterId': reporterId,
        'reporterName': reporterName,
        'contentType': document.isCourse ? 'course' : 'exercise',
        'contentId': document.id,
        'contentTitle': document.title,
        'reason': reason,
        'createdAt': FieldValue.serverTimestamp(),
      });
}

/// Compteurs dans `courseStatistics` et `exerciseStatistics`, comme le site.
/// Les règles autorisent tout visiteur à les créer et à les incrémenter.
class FirestoreStatisticsDataSource implements StatisticsRemoteDataSource {
  FirestoreStatisticsDataSource(this._db);

  final FirebaseFirestore _db;

  /// Firestore n'accepte que 30 valeurs dans une clause `whereIn`.
  static const _chunk = 30;

  static String _collectionFor(DocumentKind kind) =>
      kind == DocumentKind.course ? 'courseStatistics' : 'exerciseStatistics';

  DocumentReference<Map<String, dynamic>> _ref(LibraryDocument document) =>
      _db.collection(_collectionFor(document.kind)).doc(document.id);

  @override
  Future<Map<String, DocumentStats>> fetchStats(List<LibraryDocument> documents) async {
    final idsByCollection = <String, List<String>>{};
    for (final document in documents) {
      idsByCollection.putIfAbsent(_collectionFor(document.kind), () => []).add(document.id);
    }

    final queries = <Future<QuerySnapshot<Map<String, dynamic>>>>[];
    idsByCollection.forEach((collection, ids) {
      for (var start = 0; start < ids.length; start += _chunk) {
        final group = ids.sublist(start, min(start + _chunk, ids.length));
        queries.add(_db.collection(collection).where(FieldPath.documentId, whereIn: group).get());
      }
    });

    final stats = <String, DocumentStats>{};
    for (final snapshot in await Future.wait(queries)) {
      for (final doc in snapshot.docs) {
        stats[doc.id] = _stats(doc.data());
      }
    }
    return stats;
  }

  @override
  Future<DocumentStats> fetchDocumentStats(LibraryDocument document) async {
    final data = (await _ref(document).get()).data();
    return data == null ? DocumentStats.empty : _stats(data);
  }

  /// `set` avec fusion : le document de statistiques est créé s'il manque.
  @override
  Future<void> increment(LibraryDocument document, StatCounter counter) => _ref(document).set({
        counter == StatCounter.views ? 'viewsCount' : 'downloadCount': FieldValue.increment(1),
        'updatedAt': DocumentMapper.timestamp(),
      }, SetOptions(merge: true));

  /// Transaction : deux appareils qui aiment en même temps ne faussent pas le compte.
  @override
  Future<bool> toggleLike(LibraryDocument document, String userId) {
    final ref = _ref(document);
    return _db.runTransaction<bool>((transaction) async {
      final snapshot = await transaction.get(ref);
      final likedBy = (snapshot.data()?['likedBy'] as List?)?.whereType<String>().toSet() ?? <String>{};
      final liked = !likedBy.contains(userId);
      transaction.set(
        ref,
        {
          'likeCount': FieldValue.increment(liked ? 1 : -1),
          'likedBy': liked ? FieldValue.arrayUnion([userId]) : FieldValue.arrayRemove([userId]),
          'updatedAt': DocumentMapper.timestamp(),
        },
        SetOptions(merge: true),
      );
      return liked;
    });
  }

  static DocumentStats _stats(Map<String, dynamic> data) => DocumentStats(
        views: (data['viewsCount'] as num?)?.toInt() ?? 0,
        downloads: (data['downloadCount'] as num?)?.toInt() ?? 0,
        likes: (data['likeCount'] as num?)?.toInt() ?? 0,
        likedBy: (data['likedBy'] as List?)?.whereType<String>().toSet() ?? const {},
      );
}
