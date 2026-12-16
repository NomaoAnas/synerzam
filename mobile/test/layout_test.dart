import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/shell.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';

import 'support/app_harness.dart';

/// Chaque écran, sur un petit téléphone avec un texte agrandi : rien ne doit
/// déborder. Un débordement lève une erreur que le test attrape.
void main() {
  const screens = [
    '/',
    '/library',
    '/library?kind=exam',
    '/search',
    '/studio',
    '/account',
    '/explore',
    '/offline',
    '/discipline/mathematique',
    '/document/course/c1',
    '/document/exercise/e1',
    '/document/exam/x1',
    '/document/book/b1',
    '/document/exercise/p1',
    '/author/awa',
    '/login',
    '/register',
    '/studio/publish?kind=exam',
    '/studio/publish?kind=book',
    '/studio/edit/course/c1',
  ];

  for (final (label, size, textScale) in [
    ('petit écran, texte agrandi', const Size(320, 640), 1.3),
    ('grand écran', const Size(430, 932), 1.0),
  ]) {
    testWidgets('aucun débordement — $label', (tester) async {
      await pumpApp(tester, session: const SignedIn(member));
      tester.view.physicalSize = size * 3;
      tester.view.devicePixelRatio = 3;
      tester.platformDispatcher.textScaleFactorTestValue = textScale;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
      // Le routeur reste le même d'un écran à l'autre, onglets affichés ou non.
      final router = GoRouter.of(tester.element(find.byType(SlidingNavBar).first));

      for (final location in screens) {
        router.go(location);
        await settle(tester, total: const Duration(milliseconds: 1500));
        final error = tester.takeException();
        expect(error, isNull, reason: 'écran $location : $error');
      }
    });
  }

  // Compte créé par email, adresse pas encore confirmée : le studio mène à la
  // vérification, qui ne doit pas déborder non plus.
  testWidgets('vérification de l’adresse — petit écran, texte agrandi', (tester) async {
    await pumpApp(tester, session: const SignedIn(member, emailVerified: false));
    tester.view.physicalSize = const Size(320, 640) * 3;
    tester.view.devicePixelRatio = 3;
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    GoRouter.of(tester.element(find.byType(SlidingNavBar).first)).go('/studio/publish?kind=course');
    await settle(tester, total: const Duration(milliseconds: 1500));
    expect(tester.takeException(), isNull);
    expect(find.text('Vérifiez votre adresse email'), findsOneWidget);
  });
}
