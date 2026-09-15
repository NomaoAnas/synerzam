/// Une version de l'application publiée en téléchargement direct.
class AppRelease {
  const AppRelease({required this.version, required this.build, required this.url, this.notes = ''});

  /// « 1.0.2 », tel qu'affiché aux utilisateurs.
  final String version;

  /// Numéro de build Android : c'est lui qui dit si une version est plus récente.
  final int build;

  /// Page où la télécharger.
  final String url;

  /// Nouveautés, en une phrase ou deux.
  final String notes;
}
