import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/config/app_config.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/launch.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/theme/app_colors.dart';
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
    final colors = context.colors;

    return Scaffold(
      appBar: AppBar(title: const Text('Compte')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
        children: [
          if (user != null) _ProfileCard(user: user) else const _SignInCard(),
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
                  ListTile(
                    leading: const Icon(Icons.edit_document),
                    title: const Text('Studio'),
                    subtitle: const Text('Publier et gérer mes documents'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.go(Routes.studio),
                  ),
                  const Divider(indent: 56),
                  ListTile(
                    leading: const Icon(Icons.lock_person_outlined),
                    title: const Text('Ma bibliothèque personnelle'),
                    subtitle: const Text('Mes documents visibles par moi seul'),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => context.go(Routes.personalLibrary),
                  ),
                  const Divider(indent: 56),
                  ListTile(
                    leading: const Icon(Icons.badge_outlined),
                    title: const Text('Mon profil public'),
                    trailing: const Icon(Icons.chevron_right_rounded),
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
                ListTile(
                  leading: const Icon(Icons.language_rounded),
                  title: const Text('SynerZam sur le web'),
                  trailing: const Icon(Icons.open_in_new_rounded, size: 18),
                  onTap: () => openExternal(context, AppConfig.webBaseUrl),
                ),
                const Divider(indent: 56),
                ListTile(
                  leading: const Icon(Icons.mail_outline_rounded),
                  title: const Text('Nous écrire'),
                  subtitle: const Text(AppConfig.contactEmail),
                  onTap: () => openExternal(context, 'mailto:${AppConfig.contactEmail}'),
                ),
                const Divider(indent: 56),
                const ListTile(
                  leading: Icon(Icons.info_outline_rounded),
                  title: Text('Version'),
                  trailing: Text('1.0.0'),
                ),
              ],
            ),
          ),
          if (user != null) ...[
            const SizedBox(height: 28),
            OutlinedButton.icon(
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
              style: OutlinedButton.styleFrom(foregroundColor: colors.destructive),
              icon: const Icon(Icons.logout_rounded, size: 20),
              label: const Text('Se déconnecter'),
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
                child: FilledButton(
                  onPressed: () => context.push(Routes.login),
                  style: FilledButton.styleFrom(backgroundColor: colors.inkForeground, foregroundColor: colors.ink),
                  child: const Text('Se connecter'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton(
                  onPressed: () => context.push(Routes.register),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: colors.inkForeground,
                    side: BorderSide(color: colors.inkForeground.withValues(alpha: .35)),
                  ),
                  child: const Text('Créer un compte'),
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
    final colors = context.colors;
    final brightness = Theme.of(context).brightness;

    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Thème', style: context.text.titleSmall),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: SegmentedButton<AppThemeMode>(
              showSelectedIcon: false,
              segments: [
                for (final mode in AppThemeMode.values)
                  ButtonSegment(value: mode, icon: Icon(mode.icon, size: 18), label: Text(mode.label)),
              ],
              selected: {preferences.themeMode},
              onSelectionChanged: (selection) => controller.setThemeMode(selection.first),
            ),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Text('Couleur', style: context.text.titleSmall),
              const Spacer(),
              Text(
                accentById(preferences.accentId).label,
                style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 12,
            runSpacing: 12,
            children: [
              for (final accent in accentOptions)
                Tooltip(
                  message: accent.label,
                  child: InkResponse(
                    onTap: () => controller.setAccent(accent.id),
                    radius: 26,
                    child: AnimatedContainer(
                      duration: Motion.medium,
                      width: 42,
                      height: 42,
                      padding: const EdgeInsets.all(3),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: preferences.accentId == accent.id ? colors.foreground : Colors.transparent,
                          width: 2,
                        ),
                      ),
                      child: DecoratedBox(
                        decoration: BoxDecoration(color: accent.colorFor(brightness), shape: BoxShape.circle),
                        child: preferences.accentId == accent.id
                            ? Icon(Icons.check_rounded, size: 18, color: brightness == Brightness.dark ? Colors.black : Colors.white)
                            : null,
                      ),
                    ),
                  ),
                ),
            ],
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
