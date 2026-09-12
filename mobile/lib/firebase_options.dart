import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart' show TargetPlatform, defaultTargetPlatform, kIsWeb;

/// Configuration Firebase du projet `studnet-99cac`, partagé avec le site.
///
/// Les valeurs web sont celles du site. Android et iOS doivent chacun être
/// déclarés dans la console Firebase : la commande
///
///     flutterfire configure --project=studnet-99cac
///
/// régénère ce fichier avec leurs identifiants.
class DefaultFirebaseOptions {
  const DefaultFirebaseOptions._();

  static FirebaseOptions get currentPlatform {
    if (kIsWeb) return web;
    return switch (defaultTargetPlatform) {
      TargetPlatform.android => android,
      TargetPlatform.iOS => ios,
      _ => throw UnsupportedError('Plateforme non prise en charge par RabaNet.'),
    };
  }

  static const web = FirebaseOptions(
    apiKey: 'AIzaSyA6iMmDJHLFYYqEwL_lVDvikVRkvTzr06w',
    appId: '1:767682043722:web:02d6531f616096539cabb3',
    messagingSenderId: '767682043722',
    projectId: 'studnet-99cac',
    authDomain: 'studnet-99cac.firebaseapp.com',
    storageBucket: 'studnet-99cac.firebasestorage.app',
  );

  static FirebaseOptions get android => throw const FirebaseNotConfigured('Android');

  static FirebaseOptions get ios => throw const FirebaseNotConfigured('iOS');
}

/// Levée tant que l'application mobile n'est pas déclarée dans Firebase.
class FirebaseNotConfigured implements Exception {
  const FirebaseNotConfigured(this.platform);

  final String platform;

  @override
  String toString() =>
      "Firebase n'est pas encore configuré pour $platform. Lancez « flutterfire configure --project=studnet-99cac ».";
}
