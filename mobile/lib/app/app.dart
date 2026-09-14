import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/router.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/settings/presentation/preferences_controller.dart';

class SynerZamApp extends ConsumerWidget {
  const SynerZamApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(preferencesProvider);

    return MaterialApp.router(
      title: 'SynerZam',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.build(brightness: Brightness.light),
      darkTheme: AppTheme.build(brightness: Brightness.dark),
      themeMode: preferences.themeMode.material,
      themeAnimationDuration: Motion.medium,
      routerConfig: ref.watch(routerProvider),
      locale: const Locale('fr'),
      supportedLocales: const [Locale('fr')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
    );
  }
}
