import 'dart:math';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/data/mappers/document_mapper.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Bibliothèque lue dans Firestore, avec les mêmes requêtes que le site.
///
/// Chaque lecture de liste précise les visibilités qu'elle vise, comme les
/// règles de la base l'exigent ; le tri par date s'appuie sur l'index
/// `visibility` + `publishedAt` déclaré dans `firestore.indexes.json`.
class FirestoreDocumentDataSource implements DocumentRemoteDataSource {
  FirestoreDocumentDataSource(this._db);

  final FirebaseFirestore _db;

  /// Plafond par collection : large devant le fonds actuel.
  static const _libraryLimit = 500;

  static final _shared = [for (final visibility in DocumentVisibility.shared) visibility.name];

  /// Les documents privés n'apparaissent dans aucune liste : on ne les lit pas
  /// (ni leur code d'accès), ce qui épargne autant de lectures facturées.
  Query<Map<String, dynamic>> _publicLibrary(String collection) => _db
      .collection(collection)
      .where('visibility', isEqualTo: DocumentVisibility.public.name)
      .orderBy('publishedAt', descending: true)
      .limit(_libraryLimit);

  /// Cours et ouvrages sont lus ensemble dans `courses` ; le mappeur les distingue.
  @override
  Future<List<LibraryDocument>> fetchLibrary({bool fromCache = false}) async {
    final options = GetOptions(source: fromCache ? Source.cache : Source.serverAndCache);
    final snapshots = await Future.wait([
      _publicLibrary(DocumentMapper.courses).get(options),
      _publicLibrary(DocumentMapper.exercises).get(options),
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

  /// Les corrections se lisent parmi celles que tout le monde peut voir.
  @override
  Future<Correction?> fetchCorrection(LibraryDocument exercise) async {
    final query = _db
        .collection(DocumentMapper.corrections)
        .where('exerciseId', isEqualTo: exercise.id)
        .where('visibility', whereIn: _shared);
    final snapshot = await query.limit(1).get();
    if (snapshot.docs.isEmpty) return null;
    final doc = snapshot.docs.first;
    return DocumentMapper.correctionFromFirestore(doc.id, doc.data());
  }

  @override
  Future<List<LibraryDocument>> fetchByAuthor(String authorId, {required bool publicOnly}) async {
    // Des égalités seulement, sans tri : aucun index composite. On trie ensuite.
    Query<Map<String, dynamic>> byAuthor(String collection) {
      final query = _db.collection(collection).where('teacherId', isEqualTo: authorId);
      return publicOnly ? query.where('visibility', isEqualTo: DocumentVisibility.public.name) : query;
    }

    final snapshots = await Future.wait([
      byAuthor(DocumentMapper.courses).get(),
      byAuthor(DocumentMapper.exercises).get(),
    ]);
    return [
      for (final doc in snapshots[0].docs) DocumentMapper.fromFirestore(DocumentMapper.courses, doc.id, doc.data()),
      for (final doc in snapshots[1].docs) DocumentMapper.fromFirestore(DocumentMapper.exercises, doc.id, doc.data()),
    ]..sort((a, b) => b.publishedAt.compareTo(a.publishedAt));
  }

  /// Écrit dans `reports`, la collection prévue par les règles Firestore :
  /// l'auteur du signalement doit être l'utilisateur connecté, et la date un
  /// horodatage serveur. Le type de contenu désigne la collection, comme sur
  /// le site : un ouvrage est rangé avec les cours.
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
        'contentType': DocumentMapper.collectionFor(document.kind) == DocumentMapper.courses ? 'course' : 'exercise',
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

  /// Les compteurs suivent la collection du document : un ouvrage compte avec les cours.
  static String _collectionFor(DocumentKind kind) =>
      DocumentMapper.collectionFor(kind) == DocumentMapper.courses ? 'courseStatistics' : 'exerciseStatistics';

  DocumentReference<Map<String, dynamic>> _ref(LibraryDocument document) =>
      _db.collection(_collectionFor(document.kind)).doc(document.id);

  @override
  Future<Map<String, DocumentStats>> fetchStats(List<LibraryDocument> documents, {bool fromCache = false}) async {
    final idsByCollection = <String, Set<String>>{};
    for (final document in documents) {
      idsByCollection.putIfAbsent(_collectionFor(document.kind), () => {}).add(document.id);
    }

    final options = GetOptions(source: fromCache ? Source.cache : Source.serverAndCache);
    final queries = <Future<QuerySnapshot<Map<String, dynamic>>>>[];
    idsByCollection.forEach((collection, idSet) {
      final ids = idSet.toList();
      for (var start = 0; start < ids.length; start += _chunk) {
        final group = ids.sublist(start, min(start + _chunk, ids.length));
        queries.add(_db.collection(collection).where(FieldPath.documentId, whereIn: group).get(options));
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

  /// Transaction : deux appareils qui aiment en même temps ne faussent pas le
  /// compte. Il est recalculé à partir de la liste des personnes, ce qui
  /// corrige au passage un compte faussé (jamais négatif).
  @override
  Future<bool> toggleLike(LibraryDocument document, String userId) {
    final ref = _ref(document);
    return _db.runTransaction<bool>((transaction) async {
      final snapshot = await transaction.get(ref);
      final likedBy = (snapshot.data()?['likedBy'] as List?)?.whereType<String>().toSet() ?? <String>{};
      final liked = !likedBy.contains(userId);
      liked ? likedBy.add(userId) : likedBy.remove(userId);
      transaction.set(
        ref,
        {
          'likeCount': likedBy.length,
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
