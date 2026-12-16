import 'dart:ui' show lerpDouble;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Cadre des cinq onglets. Chaque onglet garde sa pile et sa position.
class AppShell extends StatelessWidget {
  const AppShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  // Un getter : les libellés suivent la langue choisie.
  static List<NavItem> get destinations => [
    NavItem(icon: Icons.home_outlined, selectedIcon: Icons.home_rounded, label: t('Accueil')),
    NavItem(icon: Icons.local_library_outlined, selectedIcon: Icons.local_library_rounded, label: t('Bibliothèque')),
    NavItem(icon: Icons.search_rounded, selectedIcon: Icons.manage_search_rounded, label: t('Rechercher')),
    NavItem(icon: Icons.edit_note_rounded, selectedIcon: Icons.edit_document, label: t('Studio')),
    NavItem(icon: Icons.person_outline_rounded, selectedIcon: Icons.person_rounded, label: t('Compte')),
  ];

  @override
  Widget build(BuildContext context) => Scaffold(
        body: navigationShell,
        bottomNavigationBar: SlidingNavBar(
          items: destinations,
          selectedIndex: navigationShell.currentIndex,
          // Toucher l'onglet actif ramène à sa page d'accueil.
          onSelected: (index) => navigationShell.goBranch(index, initialLocation: index == navigationShell.currentIndex),
        ),
      );
}

class NavItem {
  const NavItem({required this.icon, required this.selectedIcon, required this.label});

  final IconData icon;
  final IconData selectedIcon;
  final String label;
}

/// Barre d'onglets de SynerZam. La pastille de l'onglet actif glisse vers le
/// suivant en s'étirant — son bord avant part le premier, l'arrière suit —
/// et l'icône choisie saute légèrement en se posant.
class SlidingNavBar extends StatefulWidget {
  const SlidingNavBar({super.key, required this.items, required this.selectedIndex, required this.onSelected});

  final List<NavItem> items;
  final int selectedIndex;
  final ValueChanged<int> onSelected;

  @override
  State<SlidingNavBar> createState() => _SlidingNavBarState();
}

class _SlidingNavBarState extends State<SlidingNavBar> with SingleTickerProviderStateMixin {
  // Créé dans initState, pas paresseusement : un `late` jamais lu serait créé
  // dans dispose, quand l'arbre n'est plus consultable.
  late final AnimationController _controller;
  late int _from = widget.selectedIndex;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(vsync: this, duration: const Duration(milliseconds: 460), value: 1);
  }

  static const _pillWidth = 60.0;
  static const _pillHeight = 34.0;

  @override
  void didUpdateWidget(SlidingNavBar oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.selectedIndex != widget.selectedIndex) {
      _from = oldWidget.selectedIndex;
      _controller.forward(from: 0);
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final bottom = MediaQuery.paddingOf(context).bottom;

    return DecoratedBox(
      decoration: BoxDecoration(
        color: colors.background,
        border: Border(top: BorderSide(color: colors.border)),
      ),
      child: Padding(
        padding: EdgeInsets.only(bottom: bottom),
        child: SizedBox(
          height: 70,
          child: LayoutBuilder(
            builder: (context, constraints) {
              final slot = constraints.maxWidth / widget.items.length;
              double leftOf(int index) => index * slot + (slot - _pillWidth) / 2;

              return Stack(
                children: [
                  AnimatedBuilder(
                    animation: _controller,
                    builder: (context, _) {
                      final t = _controller.value;
                      final forward = widget.selectedIndex >= _from;
                      // Bord avant rapide, bord arrière lent : la pastille s'étire puis se resserre.
                      final lead = Curves.easeOutCubic.transform(t);
                      final trail = Curves.easeInOutCubic.transform(t);
                      final fromLeft = leftOf(_from);
                      final toLeft = leftOf(widget.selectedIndex);
                      final left = lerpDouble(fromLeft, toLeft, forward ? trail : lead)!;
                      final right = lerpDouble(fromLeft + _pillWidth, toLeft + _pillWidth, forward ? lead : trail)!;
                      return Positioned(
                        left: left,
                        width: right - left,
                        top: 9,
                        height: _pillHeight,
                        child: DecoratedBox(
                          decoration: BoxDecoration(
                            color: colors.primarySoft,
                            borderRadius: BorderRadius.circular(_pillHeight),
                          ),
                        ),
                      );
                    },
                  ),
                  Row(
                    children: [
                      for (var index = 0; index < widget.items.length; index++)
                        Expanded(
                          child: _NavButton(
                            item: widget.items[index],
                            selected: index == widget.selectedIndex,
                            onTap: () {
                              HapticFeedback.selectionClick();
                              widget.onSelected(index);
                            },
                          ),
                        ),
                    ],
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
  }
}

class _NavButton extends StatelessWidget {
  const _NavButton({required this.item, required this.selected, required this.onTap});

  final NavItem item;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Semantics(
      button: true,
      selected: selected,
      label: item.label,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            SizedBox(
              height: 34,
              child: Center(
                child: TweenAnimationBuilder<double>(
                  key: ValueKey(selected),
                  tween: Tween(begin: selected ? .6 : 1, end: 1),
                  duration: const Duration(milliseconds: 520),
                  curve: Curves.elasticOut,
                  builder: (context, value, child) => Transform.scale(scale: value, child: child),
                  child: Icon(
                    selected ? item.selectedIcon : item.icon,
                    size: 24,
                    color: selected ? colors.primaryStrong : colors.mutedForeground,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 3),
            AnimatedDefaultTextStyle(
              duration: Motion.quick,
              style: context.text.labelSmall!.copyWith(
                fontSize: 11.5,
                letterSpacing: .1,
                color: selected ? colors.foreground : colors.mutedForeground,
                fontWeight: selected ? FontWeight.w800 : FontWeight.w600,
              ),
              child: Text(item.label, maxLines: 1, overflow: TextOverflow.fade, softWrap: false),
            ),
          ],
        ),
      ),
    );
  }
}
