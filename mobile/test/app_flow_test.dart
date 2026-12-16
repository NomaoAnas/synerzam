import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:synerzam/core/i18n/i18n.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/shell.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/screens/login_screen.dart';

import 'support/app_harness.dart';

/// Parcours complets dans l'application : vrai routeur, vrais écrans, vraies
/// requêtes Firestore jouées sur une base simulée.
void main() {
  Future<void> goTo(WidgetTester tester, String location) async {
    GoRouter.of(tester.element(find.byType(SlidingNavBar).first)).go(location);
    await settle(tester);
  }

  Future<void> tab(WidgetTester tester, String label) =>
      tapAndSettle(tester, find.descendant(of: find.byType(SlidingNavBar), matching: find.text(label)));

  testWidgets('l’accueil présente le fonds public, jamais les documents privés', (tester) async {
    await pumpApp(tester);

    expect(find.text('Nouveautés'), findsOneWidget);
    expect(find.text('Les fonctions dérivées'), findsWidgets);
    expect(find.text('Devoir réservé à la classe'), findsNothing);
    // Haut de l'accueil, comme le site : la promesse, puis les familles avec
    // leur nombre réel de documents publics (un seul sujet, le privé exclu).
    expect(find.textContaining('partagés par des étudiants', findRichText: true), findsOneWidget);
    expect(find.text('Populaires :'), findsOneWidget);
    final exams = find.ancestor(of: find.text('Sujets').first, matching: find.byType(Row)).first;
    expect(find.descendant(of: exams, matching: find.text('1 document')), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('la barre d’onglets change d’écran et sa pastille suit', (tester) async {
    await pumpApp(tester);

    await tab(tester, 'Bibliothèque');
    expect(find.text('5 documents'), findsOneWidget);

    await tab(tester, 'Rechercher');
    expect(find.text('MATIÈRES'), findsOneWidget);

    await tab(tester, 'Compte');
    expect(find.text('Rejoignez SynerZam'), findsOneWidget);

    await tab(tester, 'Accueil');
    expect(find.text('Nouveautés'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('bibliothèque : les filtres à cocher taillent la liste, puis s’effacent', (tester) async {
    await pumpApp(tester);
    await tab(tester, 'Bibliothèque');

    await tapAndSettle(tester, find.widgetWithText(ToggleChip, 'Sujets'));
    expect(find.text('1 document'), findsOneWidget);
    expect(find.text('Bac 2025 de physique'), findsWidgets);

    await tapAndSettle(tester, find.widgetWithText(ToggleChip, 'Cours'));
    expect(find.text('3 documents'), findsOneWidget);

    await tapAndSettle(tester, find.text('Effacer les filtres'));
    expect(find.text('5 documents'), findsOneWidget);
  });

  testWidgets('recherche : trouve un document par son titre et filtre par famille', (tester) async {
    await pumpApp(tester);
    await tab(tester, 'Rechercher');

    await tester.enterText(find.byType(TextField), 'dérivées');
    await settle(tester);
    expect(find.text('1 résultat'), findsOneWidget);
    expect(find.text('Les fonctions dérivées'), findsWidgets);

    await tester.enterText(find.byType(TextField), 'introuvable');
    await settle(tester);
    expect(find.textContaining('Aucun résultat'), findsOneWidget);
  });

  testWidgets('fiche : compteurs, contenu, et « j’aime » réservé aux membres', (tester) async {
    await pumpApp(tester);
    await goTo(tester, '/document/course/c1');

    expect(find.text('Cours complet sur la dérivation.'), findsOneWidget);
    expect(find.text('42'), findsOneWidget, reason: 'les vues, reprises du fonds sans nouvelle lecture');
    expect(find.text('Lire le document'), findsOneWidget);

    await tapAndSettle(tester, find.byType(LikeButton));
    expect(find.text('Connectez-vous pour garder vos documents préférés.'), findsOneWidget);
  });

  testWidgets('un document ouvert rejoint « Reprendre la lecture » sur l’accueil', (tester) async {
    await pumpApp(tester);
    expect(find.text('Reprendre la lecture'), findsNothing);

    // Le routeur reste le même, que la barre d'onglets soit affichée ou non.
    final router = GoRouter.of(tester.element(find.byType(SlidingNavBar).first));
    router.go('/document/course/c2');
    await settle(tester);
    router.go('/');
    await settle(tester);
    expect(find.text('Reprendre la lecture'), findsOneWidget);

    await tapAndSettle(tester, find.widgetWithText(AppButton, 'Effacer'));
    expect(find.text('Reprendre la lecture'), findsNothing);
  });

  testWidgets('une recherche lancée est retenue parmi les recherches récentes', (tester) async {
    await pumpApp(tester);
    await tab(tester, 'Rechercher');
    await tester.enterText(find.byType(TextField), 'suites');
    await tester.testTextInput.receiveAction(TextInputAction.search);
    await settle(tester);

    await tester.enterText(find.byType(TextField), '');
    await settle(tester);
    expect(find.text('RECHERCHES RÉCENTES'), findsOneWidget);
    expect(find.text('suites'), findsOneWidget);
  });

  testWidgets('hors ligne : enregistrer un document, le retrouver, le retirer', (tester) async {
    await pumpApp(tester);
    final router = GoRouter.of(tester.element(find.byType(SlidingNavBar).first));
    router.go('/document/course/c1');
    await settle(tester);

    expect(find.text('Lire sans connexion'), findsOneWidget);
    await tapAndSettle(tester, find.widgetWithText(AppButton, 'Enregistrer'));
    expect(find.text('Disponible hors ligne'), findsOneWidget);
    expect(find.textContaining('2,3 Mo'), findsOneWidget);

    router.go('/offline');
    await settle(tester);
    expect(find.text('1 document lisible sans connexion'), findsOneWidget);
    expect(find.text('Les fonctions dérivées'), findsWidgets);

    await tapAndSettle(tester, find.byTooltip('Retirer'));
    await tapAndSettle(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Retirer')));
    expect(find.text('Aucun document hors ligne'), findsOneWidget);
  });

  testWidgets('un membre aime un document : l’écran et la base suivent', (tester) async {
    final app = await pumpApp(tester, session: const SignedIn(member));
    await goTo(tester, '/document/course/c1');

    await tapAndSettle(tester, find.byType(LikeButton));
    expect(find.byIcon(Icons.favorite_rounded), findsOneWidget);
    final stats = (await app.db.collection('courseStatistics').doc('c1').get()).data()!;
    expect(stats['likedBy'], contains('awa'));
    expect(stats['likeCount'], 1);
  });

  testWidgets('document privé : le bon code l’ouvre, un mauvais est refusé', (tester) async {
    await pumpApp(tester);
    await goTo(tester, '/document/exercise/p1');

    expect(find.text('Document privé'), findsOneWidget);
    await tester.enterText(find.byType(TextField), 'FAUX');
    await tapAndSettle(tester, find.text('Ouvrir le document'));
    expect(find.textContaining('Code incorrect'), findsOneWidget);

    await tester.enterText(find.byType(TextField), 'classe24');
    await tapAndSettle(tester, find.text('Ouvrir le document'));
    expect(find.text('Document privé'), findsNothing);
    expect(find.text('Devoir réservé à la classe'), findsWidgets);
  });

  testWidgets('connexion : un mot de passe refusé s’explique, le bon ramène au compte', (tester) async {
    final app = await pumpApp(tester);
    app.auth.rejectPassword = 'mauvais';
    await tab(tester, 'Compte');
    await tapAndSettle(tester, find.widgetWithText(AppButton, 'Se connecter'));

    await tester.enterText(find.byType(TextField).at(0), 'awa@exemple.org');
    await tester.enterText(find.byType(TextField).at(1), 'mauvais');
    await tapAndSettle(tester, find.widgetWithText(AppButton, 'Se connecter'));
    expect(find.text('Email ou mot de passe incorrect'), findsOneWidget);

    await tester.enterText(find.byType(TextField).at(1), 'correct');
    await tapAndSettle(tester, find.widgetWithText(AppButton, 'Se connecter'));
    // Le compte garde le défilement du formulaire : on remonte voir l’en-tête.
    await tester.drag(find.byType(Scrollable).first, const Offset(0, 3000));
    await settle(tester);
    expect(find.text('Awa Diallo'), findsOneWidget);
    expect(find.text('MON ESPACE'), findsOneWidget);
    expect(find.byType(LoginScreen), findsNothing, reason: 'l’écran de connexion ne doit pas revenir');
  });

  testWidgets('connexion : une adresse invalide est signalée sans appel au serveur', (tester) async {
    final app = await pumpApp(tester);
    await goTo(tester, '/login');

    await tester.enterText(find.byType(TextField).at(0), 'pas-une-adresse');
    await tester.enterText(find.byType(TextField).at(1), 'secret');
    await tapAndSettle(tester, find.widgetWithText(AppButton, 'Se connecter'));
    expect(find.text('Adresse email invalide'), findsOneWidget);
    expect(app.auth.signIns, isEmpty);
  });

  testWidgets('Studio : l’auteur retrouve tous ses documents, privés compris', (tester) async {
    await pumpApp(tester, session: const SignedIn(member));
    await tab(tester, 'Studio');

    expect(find.text('Devoir réservé à la classe'), findsWidgets);
    expect(find.text('Les fonctions dérivées'), findsWidgets);
    // La puce « Tous » compte les documents : six en tout, le privé compris.
    final all = find.ancestor(of: find.text('Tous'), matching: find.byType(Row)).first;
    expect(find.descendant(of: all, matching: find.text('6')), findsOneWidget);
  });

  testWidgets('Studio sans compte : invitation à se connecter', (tester) async {
    await pumpApp(tester);
    await tab(tester, 'Studio');
    expect(find.text('Votre espace de travail'), findsOneWidget);
  });

  testWidgets('compte : le thème sombre s’applique aussitôt', (tester) async {
    await pumpApp(tester);
    await tab(tester, 'Compte');

    await tapAndSettle(tester, find.text('Sombre'));
    final context = tester.element(find.text('Apparence'.toUpperCase()));
    expect(Theme.of(context).brightness, Brightness.dark);
  });

  testWidgets('compte : l’anglais s’applique partout, sans quitter la page', (tester) async {
    await pumpApp(tester);
    addTearDown(() => setCurrentLanguage(AppLanguage.fr));
    await tab(tester, 'Compte');

    await tapAndSettle(tester, find.text('English'));
    expect(find.text('APPEARANCE'), findsOneWidget);
    expect(find.text('Home'), findsOneWidget);
    expect(find.text('Library'), findsOneWidget);

    await tapAndSettle(tester, find.text('Français'));
    expect(find.text('Accueil'), findsOneWidget);
  });

  testWidgets('se déconnecter demande confirmation', (tester) async {
    final app = await pumpApp(tester, session: const SignedIn(member));
    await tab(tester, 'Compte');

    // Le bouton est en bas de la page : on fait défiler jusqu'à lui.
    final signOut = find.widgetWithText(AppButton, 'Se déconnecter');
    await tester.dragUntilVisible(signOut, find.byType(ListView).first, const Offset(0, -300));
    await tapAndSettle(tester, signOut);
    expect(find.text('Se déconnecter ?'), findsOneWidget);
    await tapAndSettle(tester, find.descendant(of: find.byType(AlertDialog), matching: find.text('Se déconnecter')));
    expect(find.text('Rejoignez SynerZam'), findsOneWidget);
    expect(app.auth.signIns, isEmpty);
  });
}
