import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/app/shell.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';

/// Les composants maison : ce qu'ils font, et comment ils bougent.
void main() {
  Future<void> pump(WidgetTester tester, Widget child, {Brightness brightness = Brightness.light}) =>
      tester.pumpWidget(MaterialApp(
        theme: AppTheme.build(brightness: brightness),
        home: Scaffold(body: Center(child: child)),
      ));

  double scaleOf(WidgetTester tester, Finder finder) {
    final transform = tester.widget<Transform>(
      find.descendant(of: finder, matching: find.byType(Transform)).first,
    );
    // Échelle horizontale (l'axe Z, lui, reste toujours à 1).
    return transform.transform.storage[0];
  }

  group('AppButton', () {
    testWidgets('appelle son action, s’enfonce sous le doigt puis revient', (tester) async {
      var taps = 0;
      await pump(tester, AppButton(label: 'Publier', onPressed: () => taps++));

      final gesture = await tester.startGesture(tester.getCenter(find.text('Publier')));
      // Le toucher est reconnu après un court délai, puis l'enfoncement s'anime.
      await tester.pump(const Duration(milliseconds: 150));
      await tester.pump(const Duration(milliseconds: 150));
      expect(scaleOf(tester, find.byType(Pressable)), lessThan(1));

      await gesture.up();
      await tester.pumpAndSettle();
      expect(taps, 1);
      expect(scaleOf(tester, find.byType(Pressable)), closeTo(1, .001));
    });

    testWidgets('inactif : ni action ni enfoncement', (tester) async {
      await pump(tester, const AppButton(label: 'Publier'));
      final gesture = await tester.startGesture(tester.getCenter(find.text('Publier')));
      await tester.pump(const Duration(milliseconds: 200));
      expect(scaleOf(tester, find.byType(Pressable)), 1);
      await gesture.up();
    });

    testWidgets('en attente : trois points, et un second toucher ne relance rien', (tester) async {
      var taps = 0;
      await pump(tester, AppButton(label: 'Se connecter', loading: true, onPressed: () => taps++));
      await tester.pump(const Duration(milliseconds: 400));

      expect(find.byType(WaveDots), findsOneWidget);
      await tester.tap(find.byType(AppButton));
      await tester.pump(const Duration(milliseconds: 400));
      expect(taps, 0);
    });

    testWidgets('lisible pour les lecteurs d’écran', (tester) async {
      final semantics = tester.ensureSemantics();
      await pump(tester, AppButton(label: 'Télécharger', onPressed: () {}));
      // Une seule annonce : « Télécharger », pas deux fois.
      expect(
        tester.getSemantics(find.byType(Pressable)),
        matchesSemantics(label: 'Télécharger', isButton: true, isEnabled: true, hasEnabledState: true, hasTapAction: true),
      );
      semantics.dispose();
    });

    testWidgets('toutes les variantes s’affichent en clair comme en sombre', (tester) async {
      for (final brightness in Brightness.values) {
        await pump(
          tester,
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              for (final variant in AppButtonVariant.values)
                AppButton(label: variant.name, variant: variant, icon: Icons.add, trailingIcon: Icons.arrow_forward, onPressed: () {}),
            ],
          ),
          brightness: brightness,
        );
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);
      }
    });
  });

  group('SlidingChoices', () {
    testWidgets('la pastille glisse jusqu’à l’option choisie', (tester) async {
      var selected = 'a';
      await tester.pumpWidget(MaterialApp(
        theme: AppTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => SlidingChoices<String>(
              options: const [
                ChoiceOption(value: 'a', label: 'Tout'),
                ChoiceOption(value: 'b', label: 'Cours', count: 3),
                ChoiceOption(value: 'c', label: 'Sujets'),
              ],
              selected: selected,
              onChanged: (value) => setState(() => selected = value),
            ),
          ),
        ),
      ));
      await tester.pumpAndSettle();
      double indicatorLeft() => tester.widget<AnimatedPositioned>(find.byType(AnimatedPositioned)).left!;
      final start = indicatorLeft();

      await tester.tap(find.text('Sujets'));
      await tester.pumpAndSettle();
      expect(selected, 'c');
      expect(indicatorLeft(), greaterThan(start));
      expect(find.text('3'), findsOneWidget, reason: 'le compte s’affiche dans sa bulle');
    });
  });

  group('ToggleChip', () {
    testWidgets('une coche apparaît quand elle est cochée', (tester) async {
      var selected = false;
      await tester.pumpWidget(MaterialApp(
        theme: AppTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) => ToggleChip(
              label: 'Physique',
              icon: Icons.science_outlined,
              selected: selected,
              onTap: () => setState(() => selected = !selected),
            ),
          ),
        ),
      ));
      expect(find.byIcon(Icons.check_rounded), findsNothing);
      await tester.tap(find.text('Physique'));
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.check_rounded), findsOneWidget);
    });
  });

  group('LikeButton', () {
    testWidgets('le cœur se remplit et éclate une fois', (tester) async {
      var liked = false;
      await tester.pumpWidget(MaterialApp(
        theme: AppTheme.build(brightness: Brightness.light),
        home: Scaffold(
          body: StatefulBuilder(
            builder: (context, setState) =>
                LikeButton(liked: liked, onPressed: () => setState(() => liked = !liked)),
          ),
        ),
      ));
      await tester.tap(find.byType(LikeButton));
      await tester.pump(const Duration(milliseconds: 200));
      expect(find.byIcon(Icons.favorite_rounded), findsOneWidget);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    });
  });

  group('SlidingNavBar', () {
    testWidgets('signale l’onglet touché et marque le choisi', (tester) async {
      var index = 0;
      await tester.pumpWidget(MaterialApp(
        theme: AppTheme.build(brightness: Brightness.light),
        home: StatefulBuilder(
          builder: (context, setState) => Scaffold(
            bottomNavigationBar: SlidingNavBar(
              items: AppShell.destinations,
              selectedIndex: index,
              onSelected: (value) => setState(() => index = value),
            ),
          ),
        ),
      ));
      await tester.tap(find.text('Studio'));
      await tester.pumpAndSettle();
      expect(index, 3);
      expect(find.byIcon(Icons.edit_document), findsOneWidget, reason: 'l’icône pleine de l’onglet choisi');
    });
  });
}
