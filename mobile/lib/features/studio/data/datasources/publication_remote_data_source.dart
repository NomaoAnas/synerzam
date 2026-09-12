import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:rabanet/features/library/data/mappers/document_mapper.dart';
import 'package:rabanet/features/library/domain/entities/library_document.dart';
import 'package:rabanet/features/studio/domain/entities/publication.dart';

/// Écriture des documents. Contrat de la couche données : une autre base
/// n'aurait qu'à l'implémenter.
abstract interface class PublicationRemoteDataSource {
  Future<String> create(NewDocument document);

  Future<void> attachCorrection(String exerciseId, NewCorrection correction);

  Future<void> update(LibraryDocument document, DocumentChanges changes);

  Future<void> delete(LibraryDocument document);
}

/// Écriture dans Firestore, sous la forme exacte du site.
class FirestorePublicationDataSource implements PublicationRemoteDataSource {
  FirestorePublicationDataSource(this._db);

  final FirebaseFirestore _db;

  DocumentReference<Map<String, dynamic>> _ref(LibraryDocument document) =>
      _db.collection(DocumentMapper.collectionFor(document.kind)).doc(document.id);

  @override
  Future<String> create(NewDocument document) async {
    final ref = _db.collection(DocumentMapper.collectionFor(document.kind)).doc();
    await ref.set(DocumentMapper.newDocumentToFirestore(document, id: ref.id, now: DocumentMapper.timestamp()));
    return ref.id;
  }

  /// La correction et le marquage de l'exercice partent ensemble : jamais
  /// d'exercice annoncé « corrigé » sans correction, ni l'inverse.
  @override
  Future<void> attachCorrection(String exerciseId, NewCorrection correction) async {
    final now = DocumentMapper.timestamp();
    final correctionRef = _db.collection(DocumentMapper.corrections).doc();
    final batch = _db.batch()
      ..set(
        correctionRef,
        DocumentMapper.newCorrectionToFirestore(correction, id: correctionRef.id, exerciseId: exerciseId, now: now),
      )
      ..update(_db.collection(DocumentMapper.exercises).doc(exerciseId), {
        'hasCorrection': true,
        'correctionId': correctionRef.id,
        'updatedAt': now,
      });
    await batch.commit();
  }

  @override
  Future<void> update(LibraryDocument document, DocumentChanges changes) => _ref(document).update({
        'title': changes.title,
        'description': changes.description,
        'visibility': changes.visibility.name,
        'invitationCode': changes.invitationCode ?? FieldValue.delete(),
        'isDownloadable': changes.isDownloadable,
        if (changes.exam != null) 'exam': DocumentMapper.examToFirestore(changes.exam!),
        'updatedAt': DocumentMapper.timestamp(),
      });

  /// Un exercice part avec sa correction, comme sur le site.
  @override
  Future<void> delete(LibraryDocument document) async {
    final batch = _db.batch();
    if (!document.isCourse) {
      final corrections =
          await _db.collection(DocumentMapper.corrections).where('exerciseId', isEqualTo: document.id).get();
      for (final correction in corrections.docs) {
        batch.delete(correction.reference);
      }
    }
    batch.delete(_ref(document));
    await batch.commit();
  }
}
