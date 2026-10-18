/// Paramètres des services externes.
///
/// Les valeurs par défaut sont celles du site. Chacune se remplace au
/// lancement, sans toucher au code :
///
///     flutter run --dart-define=APPWRITE_BUCKET_ID=…
class AppConfig {
  const AppConfig._();

  static const appwriteEndpoint =
      String.fromEnvironment('APPWRITE_ENDPOINT', defaultValue: 'https://fra.cloud.appwrite.io/v1');

  static const appwriteProjectId = String.fromEnvironment('APPWRITE_PROJECT_ID', defaultValue: '69825dcf000fd7634ef5');

  static const appwriteBucketId = String.fromEnvironment('APPWRITE_BUCKET_ID', defaultValue: '69825ddc003ada7dad73');

  /// Adresse du site, pour les liens de partage et les pages légales.
  static const webBaseUrl = String.fromEnvironment('WEB_BASE_URL', defaultValue: 'https://synerzam.vercel.app');

  static const contactEmail = 'synerzam@gmail.com';

  /// Version installée : doit suivre `version:` dans pubspec.yaml (un test y veille).
  static const appVersion = '1.0.4';
  static const buildNumber = 5;

  /// Fiche de la dernière version publiée, et page où la télécharger.
  static const releaseManifestUrl = 'https://synerzam.web.app/version.json';
  static const downloadPageUrl = '$webBaseUrl/application';
}
