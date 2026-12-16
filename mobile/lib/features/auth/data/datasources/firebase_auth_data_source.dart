import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:synerzam/features/auth/data/datasources/auth_remote_data_source.dart';
import 'package:synerzam/features/auth/data/mappers/user_mapper.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Authentification Firebase et profils dans la collection `users`, comme le site.
class FirebaseAuthDataSource implements AuthRemoteDataSource {
  FirebaseAuthDataSource(this._auth, this._db);

  final FirebaseAuth _auth;
  final FirebaseFirestore _db;

  /// Signale qu'un profil vient d'être créé : la session doit être recalculée
  /// alors même que le compte Firebase, lui, n'a pas changé.
  final _profileChanged = StreamController<void>.broadcast();

  /// Pendant une inscription, le compte existe avant son profil : on attend
  /// le profil pour annoncer la session, sans passer par « profil à compléter ».
  bool _registering = false;

  CollectionReference<Map<String, dynamic>> get _users => _db.collection('users');

  @override
  Stream<AuthSession> sessionChanges() {
    late final StreamController<AuthSession> controller;
    StreamSubscription<User?>? accountSubscription;
    StreamSubscription<void>? profileSubscription;

    Future<void> emit() async {
      if (_registering) return;
      try {
        controller.add(await _sessionFor(_auth.currentUser));
      } catch (error, stack) {
        controller.addError(error, stack);
      }
    }

    controller = StreamController<AuthSession>(
      onListen: () {
        accountSubscription = _auth.authStateChanges().listen((_) => emit());
        profileSubscription = _profileChanged.stream.listen((_) => emit());
      },
      onCancel: () async {
        await accountSubscription?.cancel();
        await profileSubscription?.cancel();
      },
    );
    return controller.stream;
  }

  Future<AuthSession> _sessionFor(User? account) async {
    if (account == null) return const SignedOut();
    final data = (await _users.doc(account.uid).get()).data();
    if (data == null) {
      final names = (account.displayName ?? '').trim().split(RegExp(r'\s+'));
      return ProfileRequired(
        email: account.email ?? '',
        firstName: names.isNotEmpty ? names.first : '',
        lastName: names.length > 1 ? names.sublist(1).join(' ') : '',
      );
    }
    // Un compte Google arrive déjà confirmé ; seule l'inscription par email attend le lien.
    final byPassword = account.providerData.any((info) => info.providerId == 'password');
    return SignedIn(UserMapper.fromFirestore(account.uid, data), emailVerified: account.emailVerified || !byPassword);
  }

  @override
  Future<void> signInWithEmail(String email, String password) =>
      _auth.signInWithEmailAndPassword(email: email, password: password);

  @override
  Future<AuthSession> signInWithGoogle() async {
    final provider = GoogleAuthProvider()..setCustomParameters({'prompt': 'select_account'});
    final credential = kIsWeb ? await _auth.signInWithPopup(provider) : await _auth.signInWithProvider(provider);
    return _sessionFor(credential.user);
  }

  @override
  Future<void> register(RegistrationData data) async {
    _registering = true;
    try {
      final credential = await _auth.createUserWithEmailAndPassword(email: data.email, password: data.password);
      final account = credential.user!;
      await _users
          .doc(account.uid)
          .set(UserMapper.newProfile(id: account.uid, email: account.email ?? data.email, profile: data.profile));
      // Le lien de confirmation, comme sur le site. Un échec d'envoi ne doit pas
      // annuler l'inscription : l'écran de vérification permet de le renvoyer.
      try {
        await account.sendEmailVerification();
      } catch (_) {}
    } finally {
      _registering = false;
      _profileChanged.add(null);
    }
  }

  @override
  Future<void> completeProfile(ProfileData data) async {
    final account = _auth.currentUser;
    if (account == null) throw StateError(t('Aucun compte connecté'));
    await _users.doc(account.uid).set(UserMapper.newProfile(id: account.uid, email: account.email ?? '', profile: data));
    _profileChanged.add(null);
  }

  @override
  Future<void> sendPasswordReset(String email) => _auth.sendPasswordResetEmail(email: email);

  @override
  Future<void> sendEmailVerification() async {
    final account = _auth.currentUser;
    if (account == null) throw StateError(t('Aucun compte connecté'));
    await account.sendEmailVerification();
  }

  @override
  Future<void> refreshEmailVerification() async {
    final account = _auth.currentUser;
    if (account == null) return;
    await account.reload();
    // Jeton renouvelé : les règles Firestore voient aussitôt l'adresse confirmée.
    await account.getIdToken(true);
    _profileChanged.add(null);
  }

  @override
  Future<void> signOut() => _auth.signOut();

  @override
  Future<AppUser?> fetchUser(String id) async {
    final data = (await _users.doc(id).get()).data();
    return data == null ? null : UserMapper.fromFirestore(id, data);
  }
}
