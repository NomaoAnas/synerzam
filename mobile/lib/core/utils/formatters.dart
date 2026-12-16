import 'package:intl/intl.dart';
import 'package:synerzam/core/i18n/i18n.dart';

export 'package:synerzam/core/i18n/i18n.dart' show plural;

/// 1 240 → « 1,2 k » : les listes restent alignées sans être surchargées.
String formatCount(int value) {
  if (value < 1000) return '$value';
  return NumberFormat.compact(locale: localeName).format(value);
}

/// « aujourd'hui », « hier », « il y a 3 jours » pendant un mois, puis la date
/// en toutes lettres : « 12 mars 2026 ».
String formatRelativeDate(DateTime date, {DateTime? now}) {
  final reference = now ?? DateTime.now();
  final days = DateTime(reference.year, reference.month, reference.day)
      .difference(DateTime(date.year, date.month, date.day))
      .inDays;
  if (days <= 0) return t("aujourd'hui");
  if (days == 1) return t('hier');
  if (days < 30) return t('il y a {0} jours', [days]);
  return DateFormat.yMMMMd(localeName).format(date);
}

/// Taille de fichier lisible : « 845 ko », « 2,4 Mo ».
String formatFileSize(int bytes) {
  final english = currentLanguage == AppLanguage.en;
  if (bytes < 1024) return '$bytes ${english ? 'B' : 'o'}';
  if (bytes < 1024 * 1024) return '${(bytes / 1024).round()} ${english ? 'KB' : 'ko'}';
  final megabytes = bytes / (1024 * 1024);
  return '${NumberFormat('0.#', localeName).format(megabytes)} ${english ? 'MB' : 'Mo'}';
}
