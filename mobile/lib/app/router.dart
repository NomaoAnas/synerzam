import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/app/shell.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/auth/presentation/screens/complete_profile_screen.dart';
import 'package:synerzam/features/auth/presentation/screens/login_screen.dart';
import 'package:synerzam/features/auth/presentation/screens/register_screen.dart';
import 'package:synerzam/features/auth/presentation/screens/verify_email_screen.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';
import 'package:synerzam/features/library/presentation/screens/author_screen.dart';
import 'package:synerzam/features/library/presentation/screens/document_screen.dart';
import 'package:synerzam/features/library/presentation/screens/explore_screen.dart';
import 'package:synerzam/features/library/presentation/screens/home_screen.dart';
import 'package:synerzam/features/library/presentation/screens/library_screen.dart';
import 'package:synerzam/features/library/presentation/screens/offline_screen.dart';
import 'package:synerzam/features/library/presentation/screens/reader_screen.dart';
import 'package:synerzam/features/library/presentation/screens/search_screen.dart';
import 'package:synerzam/features/settings/presentation/account_screen.dart';
import 'package:synerzam/features/studio/presentation/screens/edit_document_screen.dart';
import 'package:synerzam/features/studio/presentation/screens/publish_screen.dart';
import 'package:synerzam/features/studio/presentation/screens/studio_screen.dart';

final _rootNavigator = GlobalKey<NavigatorState>(debugLabel: 'racine');

/// Navigation de l'application : cinq onglets, et des pages plein écran
/// (fiche, lecteur, connexion, publication) posées par-dessus.
final routerProvider = Provider<GoRouter>((ref) {
  final sessionChanged = ValueNotifier<int>(0);
  ref.listen(sessionProvider, (_, _) => sessionChanged.value++);
  ref.onDispose(sessionChanged.dispose);

  String? redirect(BuildContext context, GoRouterState state) {
    final session = ref.read(sessionProvider).value;
    final path = state.matchedLocation;

    // Tant que la session n'est pas connue, on ne décide rien.
    if (session == null) return null;

    // Compte Google tout juste relié : le profil d'abord.
    if (session is ProfileRequired) return path == Routes.completeProfile ? null : Routes.completeProfile;
    if (path == Routes.completeProfile) return Routes.home;

    // Publier et modifier demandent un compte.
    if (session is SignedOut && path.startsWith('${Routes.studio}/')) {
      return Routes.loginFrom(state.uri.toString());
    }

    // Compte créé par email : le studio attend que l'adresse soit confirmée.
    final unverified = session is SignedIn && !session.emailVerified;
    if (unverified && path.startsWith(Routes.studio)) return Routes.verifyEmail;
    if (path == Routes.verifyEmail && !unverified) return session is SignedIn ? Routes.studio : Routes.login;
    return null;
  }

  DocumentKind kindOf(GoRouterState state) => DocumentKindLabels.fromSlug(state.pathParameters['kind']);

  return GoRouter(
    navigatorKey: _rootNavigator,
    initialLocation: Routes.home,
    refreshListenable: sessionChanged,
    redirect: redirect,
    routes: [
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) => AppShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(routes: [
            GoRoute(path: Routes.home, builder: (context, state) => const HomeScreen()),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: Routes.library,
              builder: (context, state) {
                final kind = state.uri.queryParameters['kind'];
                return LibraryScreen(requestedKind: kind == null ? null : DocumentKindLabels.fromSlug(kind));
              },
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: Routes.search,
              builder: (context, state) => SearchScreen(requestedQuery: state.uri.queryParameters['q']),
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(
              path: Routes.studio,
              builder: (context, state) => StudioScreen(
                requestedVisibility: DocumentVisibility.values.asNameMap()[state.uri.queryParameters['visibility']],
              ),
              routes: [
                GoRoute(
                  path: 'publish',
                  parentNavigatorKey: _rootNavigator,
                  builder: (context, state) =>
                      PublishScreen(kind: DocumentKindLabels.fromSlug(state.uri.queryParameters['kind'])),
                ),
                GoRoute(
                  path: 'edit/:kind/:id',
                  parentNavigatorKey: _rootNavigator,
                  builder: (context, state) =>
                      EditDocumentScreen(kind: kindOf(state), id: state.pathParameters['id']!),
                ),
              ],
            ),
          ]),
          StatefulShellBranch(routes: [
            GoRoute(path: Routes.account, builder: (context, state) => const AccountScreen()),
          ]),
        ],
      ),
      GoRoute(path: Routes.explore, builder: (context, state) => const ExploreScreen()),
      GoRoute(path: Routes.offline, builder: (context, state) => const OfflineScreen()),
      GoRoute(
        path: '/discipline/:name',
        builder: (context, state) => DisciplineScreen(discipline: Discipline.fromValue(state.pathParameters['name'])),
      ),
      GoRoute(
        path: '/document/:kind/:id',
        builder: (context, state) => DocumentScreen(kind: kindOf(state), id: state.pathParameters['id']!),
        routes: [
          GoRoute(
            path: 'read',
            builder: (context, state) => ReaderScreen(
              kind: kindOf(state),
              id: state.pathParameters['id']!,
              mediaIndex: int.tryParse(state.uri.queryParameters['media'] ?? '') ?? 0,
              fromCorrection: state.uri.queryParameters['correction'] == '1',
            ),
          ),
        ],
      ),
      GoRoute(path: '/author/:id', builder: (context, state) => AuthorScreen(authorId: state.pathParameters['id']!)),
      GoRoute(
        path: Routes.login,
        builder: (context, state) => LoginScreen(from: state.uri.queryParameters['from']),
      ),
      GoRoute(path: Routes.register, builder: (context, state) => const RegisterScreen()),
      GoRoute(path: Routes.completeProfile, builder: (context, state) => const CompleteProfileScreen()),
      GoRoute(path: Routes.verifyEmail, builder: (context, state) => const VerifyEmailScreen()),
    ],
  );
});
