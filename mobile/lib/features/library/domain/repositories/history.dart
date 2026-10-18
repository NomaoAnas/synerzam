/// Mémoires gardées sur l'appareil : ce que l'utilisateur a lu, ce qu'il a
/// cherché. Rien n'est envoyé au serveur.
library;

/// Documents ouverts récemment, du plus récent au plus ancien, désignés par
/// une clé « famille:identifiant ».
abstract interface class ReadingHistory {
  List<String> recent();

  Future<void> record(String documentKey);

  Future<void> clear();
}

/// Recherches récentes, de la plus récente à la plus ancienne.
abstract interface class SearchHistory {
  List<String> recent();

  Future<void> record(String term);

  Future<void> remove(String term);

  Future<void> clear();
}
