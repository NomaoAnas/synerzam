import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/config/app_config.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/launch.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/labels.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/settings/domain/preferences.dart';
import 'package:synerzam/features/settings/presentation/preferences_controller.dart';

/// Compte : le profil, l'apparence de l'application, et le reste.
class AccountScreen extends ConsumerWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(currentUserProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Compte')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
        children: [
          if (user != null) _ProfileCard(user: user) else const _SignInCard(),
          const SizedBox(height: 28),
          _Heading('Lecture'),
          Panel(
            padding: EdgeInsets.zero,
            child: _MenuRow(
              icon: Icons.download_for_offline_outlined,
              title: 'Documents hors ligne',
              subtitle: 'À lire sans connexion',
              onTap: () => context.push(Routes.offline),
            ),
          ),
          const SizedBox(height: 28),
          _Heading('Apparence'),
          const _Appearance(),
          if (user != null) ...[
            const SizedBox(height: 28),
            _Heading('Mon espace'),
            Panel(
              padding: EdgeInsets.zero,
              child: Column(
                children: [
                  _MenuRow(
                    icon: Icons.edit_document,
                    title: 'Studio',
                    subtitle: 'Publier et gérer mes documents',
                    onTap: () => context.go(Routes.studio),
                  ),
                  const Divider(indent: 68),
                  _MenuRow(
                    icon: Icons.badge_outlined,
                    title: 'Mon profil public',
                    onTap: () => context.push(Routes.author(user.id)),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 28),
          _Heading('À propos'),
          Panel(
            padding: EdgeInsets.zero,
            child: Column(
              children: [
                _MenuRow(
                  icon: Icons.language_rounded,
                  title: 'SynerZam sur le web',
                  external: true,
                  onTap: () => openExternal(context, AppConfig.webBaseUrl),
                ),
                const Divider(indent: 68),
                _MenuRow(
                  icon: Icons.mail_outline_rounded,
                  title: 'Nous écrire',
                  subtitle: AppConfig.contactEmail,
                  onTap: () => openExternal(context, 'mailto:${AppConfig.contactEmail}'),
                ),
                const Divider(indent: 68),
                const _MenuRow(icon: Icons.info_outline_rounded, title: 'Version', value: AppConfig.appVersion),
              ],
            ),
          ),
          if (user != null) ...[
            const SizedBox(height: 28),
            AppButton.secondary(
              label: 'Se déconnecter',
              icon: Icons.logout_rounded,
              expand: true,
              onPressed: () async {
                final confirmed = await confirmAction(
                  context,
                  title: 'Se déconnecter ?',
                  message: 'Vous pourrez vous reconnecter à tout moment.',
                  confirmLabel: 'Se déconnecter',
                );
                if (!confirmed) return;
                try {
                  await ref.read(signOutProvider).call();
                } catch (error) {
                  if (context.mounted) showError(context, error);
                }
              },
            ),
          ],
        ],
      ),
    );
  }
}

class _ProfileCard extends StatelessWidget {
  const _ProfileCard({required this.user});

  final AppUser user;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Panel(
      child: Row(
        children: [
          InitialsAvatar(initials: user.initials, size: 58, imageUrl: user.avatarUrl),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(user.fullName, style: context.text.titleLarge),
                Text(user.email, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    Tag(label: user.role.label, icon: user.role.icon, color: colors.primaryStrong, background: colors.primarySoft),
                    if (user.studyLevel.isNotEmpty) Tag(label: studyLevelLabel(user.studyLevel)),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SignInCard extends StatelessWidget {
  const _SignInCard();

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(color: colors.ink, borderRadius: BorderRadius.circular(Radii.xl)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Rejoignez SynerZam',
            style: AppTheme.serif(fontSize: 22, fontWeight: FontWeight.w600, color: colors.inkForeground),
          ),
          const SizedBox(height: 6),
          Text(
            'Aimez des documents, signalez un contenu, et publiez les vôtres depuis le Studio.',
            style: context.text.bodyMedium?.copyWith(color: colors.inkForeground.withValues(alpha: .75)),
          ),
          const SizedBox(height: 18),
          Row(
            children: [
              Expanded(
                child: AppButton(
                  label: 'Se connecter',
                  variant: AppButtonVariant.inverse,
                  size: AppButtonSize.medium,
                  expand: true,
                  onPressed: () => context.push(Routes.login),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: AppButton(
                  label: 'Créer un compte',
                  size: AppButtonSize.medium,
                  expand: true,
                  onPressed: () => context.push(Routes.register),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

/// Thème et couleur d'accent, appliqués à l'instant.
class _Appearance extends ConsumerWidget {
  const _Appearance();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(preferencesProvider);
    final controller = ref.read(preferencesProvider.notifier);

    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Thème', style: context.text.titleSmall),
          const SizedBox(height: 10),
          SlidingChoices<AppThemeMode>(
            expand: true,
            padding: EdgeInsets.zero,
            options: [
              for (final mode in AppThemeMode.values) ChoiceOption(value: mode, icon: mode.icon, label: mode.label),
            ],
            selected: preferences.themeMode,
            onChanged: controller.setThemeMode,
          ),
        ],
      ),
    );
  }
}

class _Heading extends StatelessWidget {
  const _Heading(this.text);

  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(left: 4, bottom: 10),
        child: Text(text.toUpperCase(), style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground)),
      );
}

/// Ligne de menu : icône dans sa pastille, libellé, et une flèche qui avance
/// sous le doigt. Sans action, elle affiche seulement une valeur.
class _MenuRow extends StatelessWidget {
  const _MenuRow({
    required this.icon,
    required this.title,
    this.subtitle,
    this.value,
    this.onTap,
    this.external = false,
  });

  final IconData icon;
  final String title;
  final String? subtitle;
  final String? value;
  final VoidCallback? onTap;
  final bool external;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Pressable(
      onTap: onTap,
      scale: .98,
      builder: (context, pressed) => AnimatedContainer(
        duration: Motion.quick,
        color: pressed ? colors.surface : Colors.transparent,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(color: colors.surface, borderRadius: BorderRadius.circular(12)),
              child: Icon(icon, size: 20, color: colors.foreground),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: context.text.titleSmall),
                  if (subtitle != null)
                    Text(subtitle!, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                ],
              ),
            ),
            if (value != null)
              Text(value!, style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground))
            else if (onTap != null)
              AnimatedSlide(
                duration: Motion.quick,
                curve: Motion.curve,
                offset: Offset(pressed ? .3 : 0, 0),
                child: Icon(
                  external ? Icons.open_in_new_rounded : Icons.arrow_forward_rounded,
                  size: 19,
                  color: pressed ? colors.primaryStrong : colors.mutedForeground,
                ),
              ),
          ],
        ),
      ),
    );
  }
}