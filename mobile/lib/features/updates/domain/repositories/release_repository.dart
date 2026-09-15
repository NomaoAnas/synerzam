import 'package:synerzam/features/updates/domain/entities/app_release.dart';

/// Dernière version publiée. L'implémentation lit aujourd'hui une fiche JSON
/// en ligne ; elle pourrait demain interroger un magasin d'applications.
abstract interface class ReleaseRepository {
  Future<AppRelease?> latest();
}
