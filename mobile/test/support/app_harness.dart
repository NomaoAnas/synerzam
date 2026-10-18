import 'dart:async';

import 'package:fake_cloud_firestore/fake_cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:synerzam/app/app.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/domain/repositories/auth_repository.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/repositories/offline_library.dart';
import 'package:synerzam/features/updates/presentation/update_banner.dart';

/// Identité simulée : une session qu'on fait changer à la main.
class FakeAuth implements AuthRepository, UserRepository {
  FakeAuth({AuthSession initial = const SignedOut()}) : _session = initial;

  AuthSession _session;
  final _changes = StreamController<AuthSession>.broadcast();
  String? rejectPassword;
  final signIns = <String>[];

  void emit(AuthSession session) {
    _session = session;
    _changes.add(session);
  }

  @override
  Stream<AuthSession> watchSession() async* {
    yield _session;
    yield* _changes.stream;
  }

  @override
  Future<void> signInWithEmail({required String email, required String password}) async {
    signIns.add(email);
    if (password == rejectPassword) throw const AuthFailure('Email ou mot de passe incorrect');
    emit(SignedIn(member));
  }

  @override
  Future<void> signOut() async => emit(const SignedOut());

  @override
  Future<AppUser?> getUser(String id) async => id == member.id ? member : null;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// Bibliothèque hors ligne en mémoire : pas de fichiers ni de réseau en test.
class MemoryOfflineLibrary implements OfflineLibrary {
  final _saved = <String, SavedDocument>{};

  @override
  List<SavedDocument> all() => _saved.values.toList().reversed.toList();

  @override
  SavedDocument? find(String key) => _saved[key];

  @override
  Future<SavedDocument> save(LibraryDocument document, {void Function(double fraction)? onProgress}) async {
    onProgress?.call(.5);
    final files = {
      for (final item in document.media)
        if (item.source == MediaSource.upload) item.id: '/hors-ligne/${item.id}',
    };
    final saved = SavedDocument(document: document, files: files, savedAt: DateTime(2026, 10, 18), bytes: 2400000);
    _saved[saved.key] = saved;
    onProgress?.call(1);
    return saved;
  }

  @override
  Future<void> remove(String key) async => _saved.remove(key);
}

const member = AppUser(id: 'awa', email: 'awa@exemple.org', firstName: 'Awa', lastName: 'Diallo', role: UserRole.teacher);

/// Base Firestore simulée, remplie comme la vraie : collections et champs du site.
Future<FakeFirebaseFirestore> seededFirestore() async {
  final db = FakeFirebaseFirestore();
  Future<void> add(String collection, String id, Map<String, dynamic> data) => db.collection(collection).doc(id).set({
        'id': id,
        'teacherId': 'awa',
        'teacherName': 'Awa Diallo',
        'visibility': 'public',
        'typeFile': 'pdf',
        'mediaItems': [
          {'id': 'm1', 'sourceType': 'upload', 'url': 'https://exemple.org/$id.pdf', 'name': '$id.pdf', 'type': 'pdf'},
        ],
        ...data,
      });

  await add('courses', 'c1', {
    'title': 'Les fonctions dérivées',
    'discipline': 'mathematique',
    'description': 'Cours complet sur la dérivation.',
    'publishedAt': '2026-09-20T10:00:00Z',
  });
  await add('courses', 'c2', {
    'title': 'La Révolution française',
    'discipline': 'histoire',
    'publishedAt': '2026-09-18T10:00:00Z',
  });
  await add('courses', 'b1', {
    'title': 'Dictionnaire des synonymes',
    'docType': 'book',
    'book': {'type': 'dictionnaire'},
    'discipline': 'francais',
    'publishedAt': '2026-09-15T10:00:00Z',
  });
  await add('exercises', 'e1', {
    'title': 'Exercices sur les suites',
    'discipline': 'mathematique',
    'hasCorrection': true,
    'correctionIncluded': true,
    'publishedAt': '2026-09-19T10:00:00Z',
  });
  await add('exercises', 'x1', {
    'title': 'Bac 2025 de physique',
    'docType': 'exam',
    'exam': {'type': 'bac', 'year': 2025},
    'discipline': 'physique',
    'publishedAt': '2026-09-17T10:00:00Z',
  });
  await add('exercises', 'p1', {
    'title': 'Devoir réservé à la classe',
    'visibility': 'private',
    'invitationCode': 'CLASSE24',
    'discipline': 'chimie',
    'publishedAt': '2026-09-21T10:00:00Z',
  });
  await db.collection('courseStatistics').doc('c1').set({'viewsCount': 42, 'downloadCount': 5, 'likeCount': 0});
  return db;
}

/// Lance l'application entière — routeur, thème, écrans — sur une base
/// simulée et une identité simulée.
Future<({FakeFirebaseFirestore db, FakeAuth auth})> pumpApp(
  WidgetTester tester, {
  AuthSession session = const SignedOut(),
  FakeFirebaseFirestore? firestore,
}) async {
  SharedPreferences.setMockInitialValues({});
  final storage = await SharedPreferences.getInstance();
  final db = firestore ?? await seededFirestore();
  final auth = FakeAuth(initial: session);

  // Un téléphone courant, pour que les mises en page soient celles du réel.
  tester.view.physicalSize = const Size(1080, 2340);
  tester.view.devicePixelRatio = 2.75;
  addTearDown(tester.view.reset);

  await tester.pumpWidget(ProviderScope(
    retry: (_, _) => null,
    overrides: [
      sharedPreferencesProvider.overrideWithValue(storage),
      firestoreProvider.overrideWithValue(db),
      authRepositoryProvider.overrideWithValue(auth),
      userRepositoryProvider.overrideWithValue(auth),
      availableUpdateProvider.overrideWith((ref) async => null),
      offlineLibraryRepositoryProvider.overrideWithValue(MemoryOfflineLibrary()),
    ],
    child: const SynerZamApp(),
  ));
  await settle(tester);
  return (db: db, auth: auth);
}

/// Laisse passer les animations et les lectures simulées. Certaines animations
/// tournent en boucle (squelettes, vitrine de la connexion) : on avance par
/// pas plutôt que d'attendre un repos qui ne viendrait jamais.
Future<void> settle(WidgetTester tester, {Duration total = const Duration(seconds: 2)}) async {
  const step = Duration(milliseconds: 100);
  for (var elapsed = Duration.zero; elapsed < total; elapsed += step) {
    await tester.pump(step);
  }
}

/// Touche un élément puis laisse l'écran se poser.
Future<void> tapAndSettle(WidgetTester tester, Finder finder) async {
  await tester.ensureVisible(finder);
  await tester.pump();
  await tester.tap(finder);
  await settle(tester);
}
