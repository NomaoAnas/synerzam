import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:synerzam/app/app.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/startup_error.dart';
import 'package:synerzam/features/settings/data/preferences_repository_impl.dart';
import 'package:synerzam/features/settings/presentation/preferences_controller.dart';
import 'package:synerzam/firebase_options.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('fr');

  try {
    await Firebase.initializeApp(options: DefaultFirebaseOptions.currentPlatform);
  } catch (error) {
    runApp(StartupErrorApp(error: error));
    return;
  }

  final storage = await SharedPreferences.getInstance();
  final preferences = await PreferencesRepositoryImpl(storage).load();

  runApp(
    ProviderScope(
      // Les erreurs sont déjà traduites et affichées avec un bouton « Réessayer » :
      // pas de nouvelles tentatives automatiques en arrière-plan.
      retry: (_, _) => null,
      overrides: [
        sharedPreferencesProvider.overrideWithValue(storage),
        initialPreferencesProvider.overrideWithValue(preferences),
      ],
      child: const SynerZamApp(),
    ),
  );
}
