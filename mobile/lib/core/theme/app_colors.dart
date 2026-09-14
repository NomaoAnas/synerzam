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

  static final light = AppPalette(
    background: hsl(0, 0, 100),
    foreground: hsl(222, 24, 12),
    card: hsl(0, 0, 100),
    surface: hsl(216, 24, 97),
    muted: hsl(216, 20, 95),
    mutedForeground: hsl(218, 11, 41),
    border: hsl(216, 18, 89),
    input: hsl(216, 16, 84),
    ink: hsl(216, 34, 13),
    inkForeground: hsl(0, 0, 100),
    paper: hsl(0, 0, 100),
    paperForeground: hsl(222, 24, 16),
    paperLine: hsl(216, 16, 90),
    success: hsl(152, 56, 29),
    warning: hsl(32, 88, 36),
    destructive: hsl(356, 70, 45),
  );

  static final dark = AppPalette(
    background: hsl(222, 20, 8),
    foreground: hsl(216, 24, 94),
    card: hsl(222, 18, 11),
    surface: hsl(222, 17, 13),
    muted: hsl(222, 16, 16),
    mutedForeground: hsl(216, 11, 64),
    border: hsl(222, 14, 20),
    input: hsl(222, 14, 24),
    ink: hsl(216, 30, 16),
    inkForeground: hsl(216, 24, 94),
    paper: hsl(0, 0, 94),
    paperForeground: hsl(222, 24, 16),
    paperLine: hsl(216, 14, 84),
    success: hsl(152, 46, 46),
    warning: hsl(36, 84, 56),
    destructive: hsl(356, 70, 60),
  );
}

/// Couleur de la marque : le bordeaux du logo (#780000), la même que sur le
/// site (`--primary` dans src/index.css). En thème sombre, une nuance plus
/// claire du même rouge garde le contraste.
class BrandColors {
  const BrandColors._();

  static Color primaryFor(Brightness brightness) =>
      brightness == Brightness.dark ? hsl(0, 68, 62) : hsl(0, 100, 24);
}
