import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/core/theme/app_theme.dart';

/// Cadre des cinq onglets. Chaque onglet garde sa pile et sa position.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  static const _destinations = [
    NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home_rounded), label: 'Accueil'),
    NavigationDestination(
      icon: Icon(Icons.local_library_outlined),
      selectedIcon: Icon(Icons.local_library_rounded),
      label: 'Bibliothèque',
    ),
    NavigationDestination(icon: Icon(Icons.search_rounded), selectedIcon: Icon(Icons.manage_search_rounded), label: 'Rechercher'),
    NavigationDestination(
      icon: Icon(Icons.edit_document),
      selectedIcon: Icon(Icons.edit_document),
      label: 'Studio',
    ),
    NavigationDestination(icon: Icon(Icons.person_outline_rounded), selectedIcon: Icon(Icons.person_rounded), label: 'Compte'),
  ];

  @override
  Widget build(BuildContext context) => Scaffold(
        body: navigationShell,
        bottomNavigationBar: DecoratedBox(
          decoration: BoxDecoration(border: Border(top: BorderSide(color: context.colors.border))),
          child: NavigationBar(
            selectedIndex: navigationShell.currentIndex,
            // Toucher l'onglet actif ramène à sa page d'accueil.
            onDestinationSelected: (index) =>
                navigationShell.goBranch(index, initialLocation: index == navigationShell.currentIndex),
            destinations: _destinations,
          ),
        ),
      );
}
