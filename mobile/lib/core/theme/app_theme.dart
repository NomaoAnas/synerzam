import 'package:flutter/cupertino.dart' show CupertinoPageTransitionsBuilder;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:synerzam/core/theme/app_colors.dart';

/// Jetons de l'application accessibles partout : `context.colors.surface`.
class AppColors extends ThemeExtension<AppColors> {
  const AppColors({required this.palette, required this.primary, required this.primarySoft, required this.primaryStrong});

  final AppPalette palette;

  /// Couleur de la marque, celle du logo.
  final Color primary;

  /// Aplat léger de l'accent : puces actives, badges.
  final Color primarySoft;

  /// Accent lisible sur [primarySoft].
  final Color primaryStrong;

  Color get background => palette.background;
  Color get foreground => palette.foreground;
  Color get card => palette.card;
  Color get surface => palette.surface;
  Color get muted => palette.muted;
  Color get mutedForeground => palette.mutedForeground;
  Color get border => palette.border;
  Color get input => palette.input;
  Color get ink => palette.ink;
  Color get inkForeground => palette.inkForeground;
  Color get paper => palette.paper;
  Color get paperForeground => palette.paperForeground;
  Color get paperLine => palette.paperLine;
  Color get success => palette.success;
  Color get warning => palette.warning;
  Color get destructive => palette.destructive;

  @override
  AppColors copyWith({AppPalette? palette, Color? primary, Color? primarySoft, Color? primaryStrong}) => AppColors(
        palette: palette ?? this.palette,
        primary: primary ?? this.primary,
        primarySoft: primarySoft ?? this.primarySoft,
        primaryStrong: primaryStrong ?? this.primaryStrong,
      );

  @override
  AppColors lerp(AppColors? other, double t) {
    if (other == null) return this;
    return AppColors(
      palette: t < .5 ? palette : other.palette,
      primary: Color.lerp(primary, other.primary, t)!,
      primarySoft: Color.lerp(primarySoft, other.primarySoft, t)!,
      primaryStrong: Color.lerp(primaryStrong, other.primaryStrong, t)!,
    );
  }
}

extension AppThemeContext on BuildContext {
  AppColors get colors => Theme.of(this).extension<AppColors>()!;
  TextTheme get text => Theme.of(this).textTheme;
  bool get isDark => Theme.of(this).brightness == Brightness.dark;
}

/// Durées des animations : lentes et posées, comme sur le site.
class Motion {
  const Motion._();

  static const quick = Duration(milliseconds: 220);
  static const medium = Duration(milliseconds: 420);
  static const slow = Duration(milliseconds: 700);
  static const curve = Curves.easeOutCubic;
}

/// Rayons et espacements : peu nombreux, pour une interface régulière.
class Radii {
  const Radii._();

  static const sm = 8.0;
  static const md = 12.0;
  static const lg = 16.0;
  static const xl = 22.0;
}

class AppTheme {
  const AppTheme._();

  /// Titres des vignettes de documents : un empattement, comme une page imprimée.
  static TextStyle serif({double? fontSize, FontWeight? fontWeight, Color? color, double? height}) =>
      TextStyle(fontFamily: 'SourceSerif4', fontSize: fontSize, fontWeight: fontWeight, color: color, height: height);

  /// Titres d'écran et de section : la police du site (Source Sans 3), grasse
  /// et resserrée, comme ses `font-display tracking-tight`.
  static TextStyle display({double? fontSize, FontWeight? fontWeight, Color? color, double? height}) => TextStyle(
        fontFamily: 'SourceSans3',
        fontSize: fontSize,
        fontWeight: fontWeight ?? FontWeight.w700,
        color: color,
        height: height,
        letterSpacing: -.4,
      );

  static ThemeData build({required Brightness brightness}) {
    final isDark = brightness == Brightness.dark;
    final palette = isDark ? AppPalette.dark : AppPalette.light;
    final primary = BrandColors.primaryFor(brightness);
    final accentHue = HSLColor.fromColor(primary).hue;
    final primarySoft = isDark ? hsl(accentHue, 30, 16) : hsl(accentHue, 38, 94);
    final primaryStrong = isDark ? hsl(accentHue, 70, 72) : HSLColor.fromColor(primary).withLightness(.22).toColor();
    final onPrimary = isDark ? hsl(24, 30, 9) : Colors.white;

    final scheme = ColorScheme(
      brightness: brightness,
      primary: primary,
      onPrimary: onPrimary,
      primaryContainer: primarySoft,
      onPrimaryContainer: primaryStrong,
      secondary: palette.ink,
      onSecondary: palette.inkForeground,
      tertiary: palette.warning,
      onTertiary: Colors.white,
      error: palette.destructive,
      onError: Colors.white,
      surface: palette.background,
      onSurface: palette.foreground,
      onSurfaceVariant: palette.mutedForeground,
      surfaceContainerLowest: palette.card,
      surfaceContainerLow: palette.surface,
      surfaceContainer: palette.surface,
      surfaceContainerHigh: palette.muted,
      surfaceContainerHighest: palette.muted,
      outline: palette.input,
      outlineVariant: palette.border,
      inverseSurface: palette.ink,
      onInverseSurface: palette.inkForeground,
      shadow: Colors.black,
      scrim: Colors.black54,
    );

    final base = ThemeData(brightness: brightness, useMaterial3: true, colorScheme: scheme, fontFamily: 'SourceSans3');
    final sans = base.textTheme.apply(fontFamily: 'SourceSans3');
    final textTheme = sans.copyWith(
      displaySmall: display(fontSize: 31, height: 1.12),
      headlineMedium: display(fontSize: 26, height: 1.15),
      headlineSmall: display(fontSize: 22, height: 1.2),
      titleLarge: sans.titleLarge?.copyWith(fontSize: 20, fontWeight: FontWeight.w700, height: 1.25, letterSpacing: -.2),
      titleMedium: sans.titleMedium?.copyWith(fontSize: 16.5, fontWeight: FontWeight.w700, height: 1.3),
      titleSmall: sans.titleSmall?.copyWith(fontSize: 14.5, fontWeight: FontWeight.w700, height: 1.3),
      bodyLarge: sans.bodyLarge?.copyWith(fontSize: 16.5, height: 1.5),
      bodyMedium: sans.bodyMedium?.copyWith(fontSize: 15, height: 1.45),
      bodySmall: sans.bodySmall?.copyWith(fontSize: 13, height: 1.4),
      labelLarge: sans.labelLarge?.copyWith(fontSize: 15, fontWeight: FontWeight.w600),
      labelMedium: sans.labelMedium?.copyWith(fontSize: 13, fontWeight: FontWeight.w600),
      labelSmall: sans.labelSmall?.copyWith(fontSize: 11.5, fontWeight: FontWeight.w700, letterSpacing: .4),
    ).apply(bodyColor: palette.foreground, displayColor: palette.foreground);

    // Même gélule que `AppButton`, pour les rares boutons Material restants.
    const shape = StadiumBorder();
    OutlineInputBorder field(Color color, [double width = 1]) => OutlineInputBorder(
          borderRadius: BorderRadius.circular(Radii.md),
          borderSide: BorderSide(color: color, width: width),
        );

    return base.copyWith(
      textTheme: textTheme,
      scaffoldBackgroundColor: palette.background,
      canvasColor: palette.background,
      dividerColor: palette.border,
      splashFactory: InkSparkle.splashFactory,
      extensions: [AppColors(palette: palette, primary: primary, primarySoft: primarySoft, primaryStrong: primaryStrong)],
      pageTransitionsTheme: const PageTransitionsTheme(builders: {
        TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
      }),
      appBarTheme: AppBarTheme(
        backgroundColor: palette.background,
        surfaceTintColor: Colors.transparent,
        foregroundColor: palette.foreground,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleSpacing: 20,
        titleTextStyle: textTheme.titleLarge,
        systemOverlayStyle: isDark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: palette.background,
        surfaceTintColor: Colors.transparent,
        indicatorColor: primarySoft,
        elevation: 0,
        height: 68,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        iconTheme: WidgetStateProperty.resolveWith(
          (states) => IconThemeData(
            size: 24,
            color: states.contains(WidgetState.selected) ? primaryStrong : palette.mutedForeground,
          ),
        ),
        labelTextStyle: WidgetStateProperty.resolveWith(
          (states) => textTheme.labelMedium!.copyWith(
            color: states.contains(WidgetState.selected) ? palette.foreground : palette.mutedForeground,
            fontWeight: states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w600,
          ),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(0, 50),
          padding: const EdgeInsets.symmetric(horizontal: 22),
          shape: shape,
          textStyle: textTheme.labelLarge,
          elevation: 0,
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(0, 50),
          padding: const EdgeInsets.symmetric(horizontal: 20),
          shape: shape,
          foregroundColor: palette.foreground,
          side: BorderSide(color: palette.border),
          textStyle: textTheme.labelLarge,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(foregroundColor: primaryStrong, textStyle: textTheme.labelLarge, shape: shape),
      ),
      iconButtonTheme: IconButtonThemeData(style: IconButton.styleFrom(foregroundColor: palette.foreground)),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: palette.surface,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 15),
        hintStyle: textTheme.bodyMedium?.copyWith(color: palette.mutedForeground),
        labelStyle: textTheme.bodyMedium?.copyWith(color: palette.mutedForeground),
        floatingLabelStyle: textTheme.bodyMedium?.copyWith(color: primaryStrong, fontWeight: FontWeight.w600),
        prefixIconColor: palette.mutedForeground,
        suffixIconColor: palette.mutedForeground,
        border: field(palette.border),
        enabledBorder: field(palette.border),
        focusedBorder: field(primary, 1.4),
        errorBorder: field(palette.destructive),
        focusedErrorBorder: field(palette.destructive, 1.4),
        errorStyle: textTheme.bodySmall?.copyWith(color: palette.destructive),
      ),
      chipTheme: ChipThemeData(
        backgroundColor: palette.background,
        selectedColor: primarySoft,
        side: BorderSide(color: palette.border),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(999)),
        labelStyle: textTheme.labelMedium!.copyWith(color: palette.foreground),
        secondaryLabelStyle: textTheme.labelMedium!.copyWith(color: primaryStrong),
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        showCheckmark: false,
      ),
      cardTheme: CardThemeData(
        color: palette.card,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(Radii.lg),
          side: BorderSide(color: palette.border),
        ),
      ),
      listTileTheme: ListTileThemeData(
        iconColor: palette.mutedForeground,
        contentPadding: const EdgeInsets.symmetric(horizontal: 20),
        titleTextStyle: textTheme.bodyLarge?.copyWith(fontWeight: FontWeight.w600),
        subtitleTextStyle: textTheme.bodySmall?.copyWith(color: palette.mutedForeground),
      ),
      bottomSheetTheme: BottomSheetThemeData(
        backgroundColor: palette.background,
        surfaceTintColor: Colors.transparent,
        showDragHandle: true,
        dragHandleColor: palette.input,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(Radii.xl))),
      ),
      dialogTheme: DialogThemeData(
        backgroundColor: palette.background,
        surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(Radii.xl)),
        titleTextStyle: textTheme.titleLarge,
      ),
      snackBarTheme: SnackBarThemeData(
        behavior: SnackBarBehavior.floating,
        backgroundColor: palette.ink,
        contentTextStyle: textTheme.bodyMedium?.copyWith(color: palette.inkForeground),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(Radii.md)),
        insetPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      ),
      tabBarTheme: TabBarThemeData(
        labelColor: palette.foreground,
        unselectedLabelColor: palette.mutedForeground,
        labelStyle: textTheme.titleSmall,
        unselectedLabelStyle: textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w600),
        indicatorColor: primary,
        indicatorSize: TabBarIndicatorSize.label,
        dividerColor: palette.border,
        tabAlignment: TabAlignment.start,
        overlayColor: WidgetStateProperty.all(Colors.transparent),
      ),
      segmentedButtonTheme: SegmentedButtonThemeData(
        style: SegmentedButton.styleFrom(
          selectedBackgroundColor: primarySoft,
          selectedForegroundColor: primaryStrong,
          side: BorderSide(color: palette.border),
          textStyle: textTheme.labelMedium,
        ),
      ),
      switchTheme: SwitchThemeData(
        trackOutlineColor: WidgetStateProperty.resolveWith(
          (states) => states.contains(WidgetState.selected) ? Colors.transparent : palette.input,
        ),
      ),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: primary, linearTrackColor: palette.muted),
      dividerTheme: DividerThemeData(color: palette.border, thickness: 1, space: 1),
    );
  }
}
