import 'package:synerzam/core/data/error_mapping.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/studio/data/datasources/publication_remote_data_source.dart';
import 'package:synerzam/features/studio/domain/entities/publication.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';

class PublicationRepositoryImpl implements PublicationRepository {
  PublicationRepositoryImpl(this._publications, this._documents, {this.onChanged});

  final PublicationRemoteDataSource _publications;
  final DocumentRemoteDataSource _documents;

  /// Appelé après chaque écriture : la bibliothèque en cache doit être relue.
  final void Function()? onChanged;

  @override
  Future<List<LibraryDocument>> getMyDocuments(String authorId) => guard(() => _documents.fetchByAuthor(authorId, publicOnly: false));

  @override
  Future<String> createDocument(NewDocument document) => _write(() => _publications.create(document));

  @override
  Future<void> attachCorrection(String exerciseId, NewCorrection correction) =>
      _write(() => _publications.attachCorrection(exerciseId, correction));

  @override
  Future<void> updateDocument(LibraryDocument document, DocumentChanges changes) =>
      _write(() => _publications.update(document, changes));

  @override
  Future<void> deleteDocument(LibraryDocument document) => _write(() => _publications.delete(document));

  Future<T> _write<T>(Future<T> Function() action) async {
    final result = await guard(action);
    onChanged?.call();
    return result;
  }
}
