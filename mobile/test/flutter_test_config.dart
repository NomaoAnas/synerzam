import 'dart:async';

import 'package:google_fonts/google_fonts.dart';
import 'package:intl/date_symbol_data_local.dart';

/// Réglages communs à tous les tests : les polices viennent des fichiers
/// embarqués dans l'application (`assets/fonts`), jamais du réseau.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  GoogleFonts.config.allowRuntimeFetching = false;
  await initializeDateFormatting('fr');
  await testMain();
}
