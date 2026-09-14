import 'package:synerzam/features/studio/domain/entities/publication.dart';

/// Choix de fichiers sur l'appareil. Contrat du domaine : l'outil de sélection
/// (aujourd'hui `file_picker`) se remplace sans toucher aux écrans.
abstract interface class DocumentPicker {
  /// Fichiers choisis, ou une liste vide si l'utilisateur annule.
  /// [extensions] restreint le choix : `['pdf']`, `['jpg', 'png']`…
  Future<List<LocalFile>> pick({bool multiple = true, List<String>? extensions});
}
