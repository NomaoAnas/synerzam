import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/presentation/launch.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/updates/domain/entities/app_release.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Version plus récente que celle installée, vérifiée une fois par lancement.
final availableUpdateProvider = FutureProvider<AppRelease?>((ref) => ref.watch(checkForUpdateProvider).call());

/// « Nouvelle version disponible » : ouvre la page de téléchargement. Masqué
/// jusqu'au prochain lancement si l'utilisateur le ferme.
class UpdateBanner extends ConsumerStatefulWidget {
  const UpdateBanner({super.key});

  @override
  ConsumerState<UpdateBanner> createState() => _UpdateBannerState();
}

class _UpdateBannerState extends ConsumerState<UpdateBanner> {
  bool _dismissed = false;

  @override
  Widget build(BuildContext context) {
    final release = ref.watch(availableUpdateProvider).value;
    if (release == null || _dismissed) return const SizedBox.shrink();

    final colors = context.colors;
    final onInk = colors.inkForeground;
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 4, 20, 10),
      child: Material(
        color: colors.ink,
        borderRadius: BorderRadius.circular(Radii.lg),
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 4, 12),
          child: Row(
            children: [
              Icon(Icons.system_update_rounded, color: onInk),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t('Nouvelle version {0}', [release.version]), style: context.text.titleSmall?.copyWith(color: onInk)),
                    Text(
                      release.notes.isEmpty ? t('Installez-la par-dessus : vos données sont conservées.') : release.notes,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: context.text.bodySmall?.copyWith(color: onInk.withValues(alpha: .75)),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              AppButton(
                label: t('Installer'),
                variant: AppButtonVariant.inverse,
                size: AppButtonSize.small,
                onPressed: () => openExternal(context, release.url),
              ),
              AppIconButton(
                tooltip: t('Plus tard'),
                size: 38,
                color: onInk.withValues(alpha: .7),
                onPressed: () => setState(() => _dismissed = true),
                icon: Icons.close_rounded,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
