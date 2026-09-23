import 'package:synerzam/features/library/domain/entities/library_document.dart';

/// Adresses de l'application. Les écrans construisent leurs liens ici, sans
/// connaître le routeur.
class Routes {
  const Routes._();

  static const home = '/';
  static const library = '/library';
  static const search = '/search';
  static const studio = '/studio';
  static const account = '/account';
  static const explore = '/explore';
  static const login = '/login';
  static const register = '/register';
  static const completeProfile = '/complete-profile';
  static const publish = '/studio/publish';

  /// Ma bibliothèque personnelle : les documents visibles par leur auteur seul.
  static const personalLibrary = '/studio/bibliotheque';

  /// Offres de la bibliothèque personnelle.
  static const membership = '/offre';

  static String libraryOf(DocumentKind kind) => '$library?kind=${kind.name}';

  static String searchFor(String query) => '$search?q=${Uri.encodeQueryComponent(query)}';

  static String discipline(Discipline discipline) => '/discipline/${discipline.name}';

  static String document(LibraryDocument document) => documentOf(document.kind, document.id);

  static String documentOf(DocumentKind kind, String id) => '/document/${kind.name}/$id';

  /// Lecteur plein écran d'un fichier du document, ou de sa correction.
  static String reader(LibraryDocument document, int mediaIndex, {bool correction = false}) =>
      '${Routes.document(document)}/read?media=$mediaIndex${correction ? '&correction=1' : ''}';

  static String author(String authorId) => '/author/$authorId';

  static String loginFrom(String from) => '$login?from=${Uri.encodeQueryComponent(from)}';

  /// Formulaire de publication ; [visibility] choisit la diffusion d'avance.
  static String publishOf(DocumentKind kind, {DocumentVisibility? visibility}) =>
      '$publish?kind=${kind.name}${visibility == null ? '' : '&visibility=${visibility.name}'}';

  static String edit(LibraryDocument document) => '/studio/edit/${document.kind.name}/${document.id}';
}
