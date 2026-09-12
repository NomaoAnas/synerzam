import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:rabanet/app/router.dart';
import 'package:rabanet/core/theme/app_colors.dart';
import 'package:rabanet/core/theme/app_theme.dart';
import 'package:rabanet/features/settings/presentation/preferences_controller.dart';

class RabaNetApp extends ConsumerWidget {
  const RabaNetApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(preferencesProvider);
    final accent = accentById(preferences.accentId);

    return MaterialApp.router(
      title: 'RabaNet',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.build(brightness: Brightness.light, accent: accent),
      darkTheme: AppTheme.build(brightness: Brightness.dark, accent: accent),
      themeMode: preferences.themeMode.material,
      themeAnimationDuration: Motion.medium,
      routerConfig: ref.watch(routerProvider),
      locale: const Locale('fr'),
      supportedLocales: const [Locale('fr')],
      localizationsDelegates: GlobalMaterialLocalizations.delegates,
    );
  }
}
