import 'dart:async';

import 'package:intl/date_symbol_data_local.dart';

/// Réglages communs à tous les tests : dates en français.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  await initializeDateFormatting('fr');
  await testMain();
}
