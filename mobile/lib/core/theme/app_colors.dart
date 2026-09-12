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

/// Couleurs d'accent proposées au visiteur, identiques à celles du site.
/// Chacune a sa déclinaison sombre ; toutes passent le contraste AA.
class AccentOption {
  const AccentOption(this.id, this.label, this.lightHsl, this.darkHsl);

  final String id;
  final String label;
  final (double, double, double) lightHsl;
  final (double, double, double) darkHsl;

  Color colorFor(Brightness brightness) {
    final (h, s, l) = brightness == Brightness.dark ? darkHsl : lightHsl;
    return hsl(h, s, l);
  }
}

const accentOptions = [
  AccentOption('ocean', 'Océan', (192, 74, 27), (188, 64, 52)),
  AccentOption('encre', 'Encre', (220, 62, 40), (216, 80, 68)),
  AccentOption('foret', 'Forêt', (158, 58, 26), (158, 52, 50)),
  AccentOption('terracotta', 'Terracotta', (16, 60, 42), (18, 68, 55)),
  AccentOption('prune', 'Prune', (300, 38, 36), (300, 46, 68)),
  AccentOption('bordeaux', 'Bordeaux', (348, 62, 38), (348, 68, 64)),
  AccentOption('ocre', 'Ocre', (36, 78, 31), (40, 80, 56)),
  AccentOption('ardoise', 'Ardoise', (210, 24, 32), (210, 28, 64)),
];

AccentOption accentById(String id) => accentOptions.firstWhere((option) => option.id == id, orElse: () => accentOptions.first);
