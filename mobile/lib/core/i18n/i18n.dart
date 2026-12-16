import 'dart:ui' show PlatformDispatcher;

import 'package:intl/intl.dart';
import 'package:synerzam/core/i18n/en.dart';

/// Langues de l'application. Le français est la langue source : chaque texte
/// est écrit en français dans le code et sert de clé au dictionnaire anglais.
enum AppLanguage { fr, en }

/// Langue du téléphone, ramenée aux langues prises en charge. Remplaçable
/// dans les tests, qui tournent en français quel que soit l'ordinateur.
AppLanguage Function() deviceLanguage = () =>
    PlatformDispatcher.instance.locale.languageCode == 'fr' ? AppLanguage.fr : AppLanguage.en;

AppLanguage _current = AppLanguage.fr;

/// Langue affichée en ce moment.
AppLanguage get currentLanguage => _current;

/// Code de langue pour `intl` : dates et nombres.
String get localeName => _current.name;

/// Change la langue de tous les textes produits ensuite. L'application se
/// reconstruit entièrement juste après (voir `SynerZamApp`).
void setCurrentLanguage(AppLanguage language) {
  _current = language;
  Intl.defaultLocale = language.name;
}

/// Traduit [fr] dans la langue courante. Les valeurs variables s'écrivent
/// `{0}`, `{1}`… dans la phrase et se passent dans [args]. Un suffixe `@xxx`
/// distingue deux sens d'un même mot français ; il n'est jamais affiché.
String t(String fr, [List<Object?> args = const []]) {
  var text = _current == AppLanguage.en ? (en[fr] ?? _strip(fr)) : _strip(fr);
  for (var i = 0; i < args.length; i++) {
    text = text.replaceAll('{$i}', '${args[i]}');
  }
  return text;
}

String _strip(String key) {
  final at = key.lastIndexOf('@');
  return at > 0 && RegExp(r'^[a-z0-9]+$').hasMatch(key.substring(at + 1)) ? key.substring(0, at) : key;
}

/// « 3 cours », « 1 exercice » : le nombre suivi du mot accordé. En anglais,
/// zéro prend le pluriel ; en français, le singulier.
String plural(int count, String one, String many) {
  final singular = _current == AppLanguage.en ? count == 1 : count <= 1;
  return '$count ${singular ? t('$one@1') : t('$many@n')}';
}
