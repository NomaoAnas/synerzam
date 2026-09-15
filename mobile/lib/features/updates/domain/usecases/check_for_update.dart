import 'package:synerzam/features/updates/domain/entities/app_release.dart';
import 'package:synerzam/features/updates/domain/repositories/release_repository.dart';

/// Une application installée depuis un lien ne se met pas à jour seule : au
/// lancement, on regarde si une version plus récente est publiée. Une panne
/// de réseau ne doit rien bloquer : faute de réponse, pas d'avis.
class CheckForUpdate {
  const CheckForUpdate(this._releases, {required this.installedBuild});

  final ReleaseRepository _releases;
  final int installedBuild;

  Future<AppRelease?> call() async {
    try {
      final latest = await _releases.latest();
      return latest != null && latest.build > installedBuild ? latest : null;
    } catch (_) {
      return null;
    }
  }
}
