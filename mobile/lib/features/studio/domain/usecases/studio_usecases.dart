import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';
import 'package:synerzam/features/studio/domain/usecases/publish_document.dart';

class GetMyDocuments {
  const GetMyDocuments(this._publications);
  final PublicationRepository _publications;

  Future<List<LibraryDocument>> call(String authorId) => _publications.getMyDocuments(authorId);
}

class UpdateDocument {
  const UpdateDocument(this._publications);
  final PublicationRepository _publications;

  Future<void> call(LibraryDocument document, DocumentChanges changes) {
    if (changes.title.trim().length < 3) {
      throw const ValidationFailure('Le titre doit contenir au moins 3 caractères');
    }
    // Sortir un ouvrage de la bibliothèque personnelle demande la même
    // déclaration qu'à son dépôt.
    final rightsConfirmed = document.rightsConfirmed || changes.rightsConfirmed;
    if (needsSharingRights(document.kind, changes.visibility) && !rightsConfirmed) {
      throw sharingRightsMissing;
    }
    final isPrivate = changes.visibility == DocumentVisibility.private;
    return _publications.updateDocument(
      document,
      DocumentChanges(
        title: changes.title.trim(),
        description: changes.description.trim(),
        visibility: changes.visibility,
        isDownloadable: changes.isDownloadable,
        // Un document qui devient privé reçoit un code s'il n'en a pas encore.
        invitationCode: isPrivate ? (changes.invitationCode ?? generateInvitationCode()) : null,
        exam: document.isExam ? changes.exam : null,
        book: document.isBook ? changes.book : null,
        rightsConfirmed: document.isBook && rightsConfirmed,
      ),
    );
  }
}

class DeleteDocument {
  const DeleteDocument(this._publications);
  final PublicationRepository _publications;

  Future<void> call(LibraryDocument document) => _publications.deleteDocument(document);
}
