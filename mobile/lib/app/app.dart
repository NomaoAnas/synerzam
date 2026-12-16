import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/router.dart';
import 'package:synerzam/core/i18n/i18n.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/settings/presentation/preferences_controller.dart';

class SynerZamApp extends ConsumerWidget {
  const SynerZamApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(preferencesProvider);
    final language = preferences.effectiveLanguage;
    // Les textes sont traduits à la construction de chaque écran.
    setCurrentLanguage(language);

    return MaterialApp.router(
      title: 'SynerZam',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.build(brightness: Brightness.light),
      darkTheme: AppTheme.build(brightness: Brightness.dark),
      themeMode: preferences.themeMode.material,
      themeAnimationDuration: Motion.medium,
      routerConfig: ref.watch(routerProvider),
      locale: Locale(language.name),
      supportedLocales: const [Locale('fr'), Locale('en')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
    );
  }
}
