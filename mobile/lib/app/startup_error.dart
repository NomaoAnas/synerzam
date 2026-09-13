import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/theme/app_colors.dart';
import 'package:synerzam/core/theme/app_theme.dart';

/// Affiché si Firebase ne démarre pas : le plus souvent, l'application n'a pas
/// encore été déclarée dans la console Firebase.
class StartupErrorApp extends StatelessWidget {
  const StartupErrorApp({super.key, required this.error});

  final Object error;

  @override
  Widget build(BuildContext context) => MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: AppTheme.build(brightness: Brightness.light, accent: accentOptions.first),
        home: Builder(
          builder: (context) => Scaffold(
            body: SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(28),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Icon(Icons.cloud_off_rounded, size: 40, color: context.colors.mutedForeground),
                    const SizedBox(height: 20),
                    Text('SynerZam ne peut pas démarrer', style: context.text.headlineSmall),
                    const SizedBox(height: 12),
                    Text(
                      'La connexion au service n’a pas pu être établie.',
                      style: context.text.bodyLarge?.copyWith(color: context.colors.mutedForeground),
                    ),
                    const SizedBox(height: 20),
                    SizedBox(
                      width: double.infinity,
                      child: Panel(
                        color: context.colors.surface,
                        child: SelectableText('$error', style: context.text.bodySmall),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
}
