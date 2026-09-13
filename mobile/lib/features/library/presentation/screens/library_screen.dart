import 'package:flutter/material.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/widgets/document_list_view.dart';

/// Bibliothèque : cours, exercices et sujets, chacun dans son onglet.
class LibraryScreen extends StatefulWidget {
  const LibraryScreen({super.key, this.requestedKind});

  /// Onglet demandé par un lien (« Tout voir » des sujets…).
  final DocumentKind? requestedKind;

  @override
  State<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends State<LibraryScreen> with SingleTickerProviderStateMixin {
  late final _tabs = TabController(
    length: DocumentKind.values.length,
    vsync: this,
    initialIndex: (widget.requestedKind ?? DocumentKind.course).index,
  );

  @override
  void didUpdateWidget(LibraryScreen oldWidget) {
    super.didUpdateWidget(oldWidget);
    final kind = widget.requestedKind;
    if (kind != null && kind != oldWidget.requestedKind) _tabs.animateTo(kind.index);
  }

  @override
  void dispose() {
    _tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          title: const Text('Bibliothèque'),
          bottom: TabBar(
            controller: _tabs,
            isScrollable: true,
            padding: const EdgeInsets.symmetric(horizontal: 8),
            tabs: [for (final kind in DocumentKind.values) Tab(text: kind.plural)],
          ),
        ),
        body: TabBarView(
          controller: _tabs,
          children: [
            for (final kind in DocumentKind.values)
              DocumentListView(
                scope: (document) => document.kind == kind,
                noun: switch (kind) {
                  DocumentKind.course => ('cours', 'cours'),
                  DocumentKind.exercise => ('exercice', 'exercices'),
                  DocumentKind.exam => ('sujet', 'sujets'),
                },
              ),
          ],
        ),
      );
}
