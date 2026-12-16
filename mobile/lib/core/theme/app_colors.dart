import 'package:flutter/material.dart';

/// Couleur définie comme sur le site : teinte, saturation et luminosité.
Color hsl(double hue, double saturation, double lightness) =>
    HSLColor.fromAHSL(1, hue, saturation / 100, lightness / 100).toColor();

/// Palette de l'application, reprise des jetons du site (`src/index.css`).
class AppPalette {
  const AppPalette({
    required this.background,
    required this.foreground,
    required this.card,
    required this.surface,
    required this.muted,
    required this.mutedForeground,
    required this.border,
    required this.input,
    required this.ink,
    required this.inkForeground,
    required this.paper,
    required this.paperForeground,
    required this.paperLine,
    required this.success,
    required this.warning,
    required this.destructive,
  });

  final Color background;
  final Color foreground;
  final Color card;

  /// Fond intermédiaire : bandeaux, champs, plan de travail des vignettes.
  final Color surface;
  final Color muted;
  final Color mutedForeground;
  final Color border;
  final Color input;

  /// Aplat sombre des encarts d'appel.
  final Color ink;
  final Color inkForeground;

  /// Page composée d'une vignette : reste claire, même en thème sombre.
  final Color paper;
  final Color paperForeground;
  final Color paperLine;

  final Color success;
  final Color warning;
  final Color destructive;

  // Salle de lecture : bouleau, papier et noyer, comme le site.
  static final light = AppPalette(
    background: hsl(40, 33, 99),
    foreground: hsl(24, 20, 12),
    card: hsl(0, 0, 100),
    surface: hsl(36, 36, 95),
    muted: hsl(35, 26, 94),
    mutedForeground: hsl(28, 10, 38),
    border: hsl(34, 22, 86),
    input: hsl(32, 18, 80),
    ink: hsl(24, 18, 13),
    inkForeground: hsl(38, 33, 96),
    paper: hsl(0, 0, 100),
    paperForeground: hsl(222, 24, 16),
    paperLine: hsl(34, 16, 89),
    success: hsl(152, 56, 29),
    warning: hsl(32, 88, 36),
    destructive: hsl(356, 70, 45),
  );

  static final dark = AppPalette(
    background: hsl(24, 14, 8),
    foreground: hsl(36, 24, 93),
    card: hsl(24, 12, 11),
    surface: hsl(24, 11, 13),
    muted: hsl(24, 10, 15),
    mutedForeground: hsl(34, 10, 64),
    border: hsl(24, 9, 20),
    input: hsl(24, 9, 24),
    ink: hsl(24, 16, 6),
    inkForeground: hsl(36, 24, 93),
    paper: hsl(0, 0, 94),
    paperForeground: hsl(222, 24, 16),
    paperLine: hsl(34, 12, 84),
    success: hsl(152, 45, 48),
    warning: hsl(35, 85, 58),
    destructive: hsl(356, 70, 60),
  );
}

/// Couleur de la marque, la même que sur le site (`--primary` dans
/// src/index.css) : le noyer des rayonnages, et en thème sombre le miel des
/// lampes de lecture, qui garde le contraste.
class BrandColors {
  const BrandColors._();

  static Color primaryFor(Brightness brightness) =>
      brightness == Brightness.dark ? hsl(34, 60, 62) : hsl(25, 52, 28);
}
