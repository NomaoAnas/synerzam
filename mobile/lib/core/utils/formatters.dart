import 'package:intl/intl.dart';

/// 1 240 → « 1,2 k » : les listes restent alignées sans être surchargées.
String formatCount(int value) {
  if (value < 1000) return '$value';
  return NumberFormat.compact(locale: 'fr').format(value);
}

/// « aujourd'hui », « hier », « il y a 3 jours » pendant un mois, puis la date
/// en toutes lettres : « 12 mars 2026 ».
String formatRelativeDate(DateTime date, {DateTime? now}) {
  final reference = now ?? DateTime.now();
  final days = DateTime(reference.year, reference.month, reference.day)
      .difference(DateTime(date.year, date.month, date.day))
      .inDays;
  if (days <= 0) return "aujourd'hui";
  if (days == 1) return 'hier';
  if (days < 30) return 'il y a $days jours';
  return DateFormat.yMMMMd('fr').format(date);
}

/// Taille de fichier lisible : « 845 ko », « 2,4 Mo ».
String formatFileSize(int bytes) {
  if (bytes < 1024) return '$bytes o';
  if (bytes < 1024 * 1024) return '${(bytes / 1024).round()} ko';
  final megabytes = bytes / (1024 * 1024);
  return '${NumberFormat('0.#', 'fr').format(megabytes)} Mo';
}

/// « 3 cours », « 1 exercice » : le pluriel sans y penser.
String plural(int count, String one, String many) => '$count ${count > 1 ? many : one}';
