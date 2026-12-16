/// Composition de l'application : le seul fichier qui relie les contrats du
/// domaine à leurs implémentations.
///
/// Changer de base de données, de stockage ou de fournisseur d'identité se
/// fait ici, en remplaçant une implémentation par une autre ; le domaine et
/// les écrans n'en savent rien. Les tests remplacent ces fournisseurs par des
/// doublures avec `ProviderScope(overrides: […])`.
library;

import 'package:appwrite/appwrite.dart' as appwrite;
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:dio/dio.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/config/app_config.dart';
import 'package:synerzam/core/data/sync_stamps.dart';
import 'package:synerzam/features/auth/data/datasources/auth_remote_data_source.dart';
import 'package:synerzam/features/auth/data/datasources/firebase_auth_data_source.dart';
import 'package:synerzam/features/auth/data/repositories/auth_repository_impl.dart';
import 'package:synerzam/features/auth/domain/repositories/auth_repository.dart';
import 'package:synerzam/features/auth/domain/usecases/auth_usecases.dart';
import 'package:synerzam/features/library/data/datasources/firestore_library_data_sources.dart';
import 'package:synerzam/features/library/data/datasources/library_remote_data_sources.dart';
import 'package:synerzam/features/library/data/repositories/library_repositories_impl.dart';
import 'package:synerzam/features/library/data/services/dio_download_service.dart';
import 'package:path_provider/path_provider.dart';
import 'package:synerzam/features/library/data/services/file_offline_library.dart';
import 'package:synerzam/features/library/data/services/shared_preferences_history.dart';
import 'package:synerzam/features/library/data/services/shared_preferences_view_ledger.dart';
import 'package:synerzam/features/library/domain/repositories/download_service.dart';
import 'package:synerzam/features/library/domain/repositories/history.dart';
import 'package:synerzam/features/library/domain/repositories/offline_library.dart';
import 'package:synerzam/features/library/domain/usecases/save_for_offline.dart';
import 'package:synerzam/features/library/domain/repositories/library_repositories.dart';
import 'package:synerzam/features/library/domain/usecases/download_document.dart';
import 'package:synerzam/features/library/domain/usecases/library_usecases.dart';
import 'package:synerzam/features/settings/data/preferences_repository_impl.dart';
import 'package:synerzam/features/settings/domain/preferences.dart';
import 'package:synerzam/features/studio/data/datasources/publication_remote_data_source.dart';
import 'package:synerzam/features/studio/data/repositories/publication_repository_impl.dart';
import 'package:synerzam/features/studio/data/services/appwrite_file_storage.dart';
import 'package:synerzam/features/studio/data/services/device_document_picker.dart';
import 'package:synerzam/features/studio/data/services/pdfx_thumbnail_generator.dart';
import 'package:synerzam/features/studio/domain/repositories/document_picker.dart';
import 'package:synerzam/features/studio/domain/repositories/studio_repositories.dart';
import 'package:synerzam/features/studio/domain/usecases/publish_document.dart';
import 'package:synerzam/features/studio/domain/usecases/studio_usecases.dart';
import 'package:synerzam/features/updates/data/repositories/http_release_repository.dart';
import 'package:synerzam/features/updates/domain/repositories/release_repository.dart';
import 'package:synerzam/features/updates/domain/usecases/check_for_update.dart';
import 'package:shared_preferences/shared_preferences.dart';

/* ------------------------------------------------------------------
   Outils externes
   ------------------------------------------------------------------ */

/// Copie locale activée : les listes déjà lues se rouvrent sans réseau et sans
/// lecture facturée (voir `DocumentRepositoryImpl`).
final firestoreProvider = Provider<FirebaseFirestore>(
  (ref) => FirebaseFirestore.instance
    ..settings = const Settings(persistenceEnabled: true, cacheSizeBytes: 100 * 1024 * 1024),
);

final firebaseAuthProvider = Provider<FirebaseAuth>((ref) => FirebaseAuth.instance);

final appwriteClientProvider = Provider<appwrite.Client>(
  (ref) => appwrite.Client().setEndpoint(AppConfig.appwriteEndpoint).setProject(AppConfig.appwriteProjectId),
);

final dioProvider = Provider<Dio>(
  (ref) => Dio(BaseOptions(connectTimeout: const Duration(seconds: 20), receiveTimeout: const Duration(minutes: 5))),
);

/// Chargé avant le lancement, dans `main()`.
final sharedPreferencesProvider = Provider<SharedPreferences>(
  (ref) => throw UnimplementedError('SharedPreferences est fourni par main()'),
);

/* ------------------------------------------------------------------
   Sources de données
   ------------------------------------------------------------------ */

final documentRemoteDataSourceProvider = Provider<DocumentRemoteDataSource>(
  (ref) => FirestoreDocumentDataSource(ref.watch(firestoreProvider)),
);

final statisticsRemoteDataSourceProvider = Provider<StatisticsRemoteDataSource>(
  (ref) => FirestoreStatisticsDataSource(ref.watch(firestoreProvider)),
);

final authRemoteDataSourceProvider = Provider<AuthRemoteDataSource>(
  (ref) => FirebaseAuthDataSource(ref.watch(firebaseAuthProvider), ref.watch(firestoreProvider)),
);

final publicationRemoteDataSourceProvider = Provider<PublicationRemoteDataSource>(
  (ref) => FirestorePublicationDataSource(ref.watch(firestoreProvider)),
);

/* ------------------------------------------------------------------
   Dépôts et services, exposés par leur contrat
   ------------------------------------------------------------------ */

/// Dernières lectures complètes sur le serveur, gardées entre deux lancements.
final syncStampsProvider = Provider<SyncStamps>((ref) => SharedPreferencesSyncStamps(ref.watch(sharedPreferencesProvider)));

final _documentRepositoryImplProvider = Provider<DocumentRepositoryImpl>(
  (ref) => DocumentRepositoryImpl(ref.watch(documentRemoteDataSourceProvider), stamps: ref.watch(syncStampsProvider)),
);

final documentRepositoryProvider = Provider<DocumentRepository>((ref) => ref.watch(_documentRepositoryImplProvider));

final statisticsRepositoryProvider = Provider<StatisticsRepository>(
  (ref) => StatisticsRepositoryImpl(ref.watch(statisticsRemoteDataSourceProvider), stamps: ref.watch(syncStampsProvider)),
);

final _authRepositoryImplProvider = Provider<AuthRepositoryImpl>(
  (ref) => AuthRepositoryImpl(ref.watch(authRemoteDataSourceProvider)),
);

final authRepositoryProvider = Provider<AuthRepository>((ref) => ref.watch(_authRepositoryImplProvider));

final userRepositoryProvider = Provider<UserRepository>((ref) => ref.watch(_authRepositoryImplProvider));

final publicationRepositoryProvider = Provider<PublicationRepository>((ref) {
  final library = ref.watch(_documentRepositoryImplProvider);
  return PublicationRepositoryImpl(
    ref.watch(publicationRemoteDataSourceProvider),
    ref.watch(documentRemoteDataSourceProvider),
    // Après une écriture, le fonds en cache est périmé.
    onChanged: library.invalidate,
  );
});

final fileStorageProvider = Provider<FileStorage>(
  (ref) => AppwriteFileStorage(
    client: ref.watch(appwriteClientProvider),
    endpoint: AppConfig.appwriteEndpoint,
    projectId: AppConfig.appwriteProjectId,
    bucketId: AppConfig.appwriteBucketId,
  ),
);

final thumbnailGeneratorProvider = Provider<ThumbnailGenerator>((ref) => const PdfxThumbnailGenerator());

final documentPickerProvider = Provider<DocumentPicker>((ref) => const DeviceDocumentPicker());

final downloadServiceProvider = Provider<DownloadService>((ref) => DioDownloadService(ref.watch(dioProvider)));

/// Consultations déjà comptées depuis cet appareil.
final viewLedgerProvider = Provider<ViewLedger>(
  (ref) => SharedPreferencesViewLedger(ref.watch(sharedPreferencesProvider)),
);

/// Documents gardés sur l'appareil pour la lecture hors ligne.
final offlineLibraryRepositoryProvider = Provider<OfflineLibrary>(
  (ref) => FileOfflineLibrary(ref.watch(dioProvider), ref.watch(sharedPreferencesProvider), getApplicationDocumentsDirectory),
);

/// Lectures et recherches récentes, gardées sur l'appareil.
final readingHistoryRepositoryProvider = Provider<ReadingHistory>(
  (ref) => SharedPreferencesReadingHistory(ref.watch(sharedPreferencesProvider)),
);

final searchHistoryRepositoryProvider = Provider<SearchHistory>(
  (ref) => SharedPreferencesSearchHistory(ref.watch(sharedPreferencesProvider)),
);

final preferencesRepositoryProvider = Provider<PreferencesRepository>(
  (ref) => PreferencesRepositoryImpl(ref.watch(sharedPreferencesProvider)),
);

final releaseRepositoryProvider = Provider<ReleaseRepository>(
  (ref) => HttpReleaseRepository(ref.watch(dioProvider), AppConfig.releaseManifestUrl),
);

/* ------------------------------------------------------------------
   Cas d'usage
   ------------------------------------------------------------------ */

final getLibraryProvider = Provider((ref) => GetLibrary(ref.watch(documentRepositoryProvider)));
final getDocumentProvider = Provider((ref) => GetDocument(ref.watch(documentRepositoryProvider)));
final getCorrectionProvider = Provider((ref) => GetCorrection(ref.watch(documentRepositoryProvider)));
final getAuthorDocumentsProvider = Provider((ref) => GetAuthorDocuments(ref.watch(documentRepositoryProvider)));
final reportDocumentProvider = Provider((ref) => ReportDocument(ref.watch(documentRepositoryProvider)));
final getStatsProvider = Provider((ref) => GetStats(ref.watch(statisticsRepositoryProvider)));
final getDocumentStatsProvider = Provider((ref) => GetDocumentStats(ref.watch(statisticsRepositoryProvider)));
final recordViewProvider = Provider(
  (ref) => RecordView(ref.watch(statisticsRepositoryProvider), ref.watch(viewLedgerProvider)),
);
final toggleLikeProvider = Provider((ref) => ToggleLike(ref.watch(statisticsRepositoryProvider)));
final saveForOfflineProvider = Provider(
  (ref) => SaveForOffline(ref.watch(offlineLibraryRepositoryProvider), ref.watch(statisticsRepositoryProvider)),
);
final downloadDocumentProvider = Provider(
  (ref) => DownloadDocument(ref.watch(downloadServiceProvider), ref.watch(statisticsRepositoryProvider)),
);

final watchSessionProvider = Provider((ref) => WatchSession(ref.watch(authRepositoryProvider)));
final signInWithEmailProvider = Provider((ref) => SignInWithEmail(ref.watch(authRepositoryProvider)));
final signInWithGoogleProvider = Provider((ref) => SignInWithGoogle(ref.watch(authRepositoryProvider)));
final registerProvider = Provider((ref) => Register(ref.watch(authRepositoryProvider)));
final completeProfileProvider = Provider((ref) => CompleteProfile(ref.watch(authRepositoryProvider)));
final sendPasswordResetProvider = Provider((ref) => SendPasswordReset(ref.watch(authRepositoryProvider)));
final signOutProvider = Provider((ref) => SignOut(ref.watch(authRepositoryProvider)));
final sendEmailVerificationProvider = Provider((ref) => SendEmailVerification(ref.watch(authRepositoryProvider)));
final refreshEmailVerificationProvider = Provider((ref) => RefreshEmailVerification(ref.watch(authRepositoryProvider)));
final getUserProfileProvider = Provider((ref) => GetUserProfile(ref.watch(userRepositoryProvider)));
final checkForUpdateProvider = Provider(
  (ref) => CheckForUpdate(ref.watch(releaseRepositoryProvider), installedBuild: AppConfig.buildNumber),
);


final getMyDocumentsProvider = Provider((ref) => GetMyDocuments(ref.watch(publicationRepositoryProvider)));
final updateDocumentProvider = Provider((ref) => UpdateDocument(ref.watch(publicationRepositoryProvider)));
final deleteDocumentProvider = Provider((ref) => DeleteDocument(ref.watch(publicationRepositoryProvider)));
final publishDocumentProvider = Provider(
  (ref) => PublishDocument(
    ref.watch(publicationRepositoryProvider),
    ref.watch(fileStorageProvider),
    ref.watch(thumbnailGeneratorProvider),
  ),
);
