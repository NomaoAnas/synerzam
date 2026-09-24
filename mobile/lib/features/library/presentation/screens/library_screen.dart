import 'package:flutter/material.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/domain/services/document_query.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/widgets/document_list_view.dart';

/// Bibliothèque : tout le fonds sur un seul écran.
///
/// Plus d'onglet par famille de documents — cours, exercices, sujets et
/// ouvrages sont mêlés, et les filtres à cocher taillent la liste : plusieurs
/// matières, plusieurs formats, une épreuve, tout à la fois si besoin. Comme
/// sur le site.
class LibraryScreen extends StatelessWidget {
  const LibraryScreen({super.key, this.requestedKind});

  /// Famille cochée d'avance par un lien (le « Tout voir » des sujets…).
  final DocumentKind? requestedKind;

  @override
  Widget build(BuildContext context) {
    final kind = requestedKind;

    return Scaffold(
      appBar: AppBar(title: const Text('Bibliothèque')),
      body: DocumentListView(
        // Un lien vers une autre famille rouvre la liste sur ce qu'il demande.
        key: ValueKey(kind),
        noun: kind?.noun ?? ('document', 'documents'),
        initialQuery: DocumentQuery(kinds: kind == null ? const {} : {kind}),
      ),
    );
  }
}
