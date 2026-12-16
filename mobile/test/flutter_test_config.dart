import 'dart:async';

import 'package:intl/date_symbol_data_local.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Réglages communs à tous les tests : l'application en français, quelle que
/// soit la langue de l'ordinateur qui les lance.
Future<void> testExecutable(FutureOr<void> Function() testMain) async {
  await initializeDateFormatting();
  deviceLanguage = () => AppLanguage.fr;
  await testMain();
}
