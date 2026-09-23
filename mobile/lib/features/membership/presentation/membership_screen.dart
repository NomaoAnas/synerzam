import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/presentation/launch.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/presentation/widgets/state_views.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:intl/intl.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/membership/domain/entities/plan.dart';
import 'package:synerzam/features/membership/presentation/membership_providers.dart';

/// Mon offre : ce que contient la bibliothèque personnelle, et de quoi
/// l'agrandir. Le paiement se fait par mobile money, sur la page du
/// prestataire ouverte dans le navigateur ; l'offre s'active toute seule au
/// retour.
class MembershipScreen extends ConsumerStatefulWidget {
  const MembershipScreen({super.key});

  @override
  ConsumerState<MembershipScreen> createState() => _MembershipScreenState();
}

class _MembershipScreenState extends ConsumerState<MembershipScreen> {
  Plan? _busy;

  Future<void> _choose(Plan plan) async {
    setState(() => _busy = plan);
    try {
      final url = await ref.read(startCheckoutProvider).call(plan);
      if (!mounted) return;
      await openExternal(context, url.toString());
      if (mounted) {
        showMessage(context, 'Revenez ici une fois le paiement terminé : votre offre s’activera toute seule.');
      }
    } catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _busy = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ref.watch(currentUserProvider);
    final quota = ref.watch(personalQuotaProvider);
    final membership = ref.watch(membershipProvider).value;
    final active = membership?.activePlan(DateTime.now()) ?? Plan.gratuit;

    if (user == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Mon offre')),
        body: EmptyState(
          icon: Icons.workspace_premium_outlined,
          title: 'Votre offre',
          message: 'Connectez-vous pour voir votre bibliothèque personnelle et les offres.',
          actionLabel: 'Se connecter',
          onAction: () => context.push(Routes.login),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(title: const Text('Mon offre')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
        children: [
          Text(
            'Publier un document ou le partager avec un code reste gratuit, sans limite. Seuls les documents que vous gardez pour vous dépendent de votre offre.',
            style: context.text.bodyMedium?.copyWith(color: context.colors.mutedForeground),
          ),
          const SizedBox(height: 18),
          if (quota != null) MembershipQuotaBar(quota: quota, padding: EdgeInsets.zero),
          if (membership?.periodEnd != null && active.isPaid) ...[
            const SizedBox(height: 10),
            Text(
              'Offre ${active.label} active jusqu’au ${DateFormat.yMMMMd('fr').format(membership!.periodEnd!)}.',
              style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground),
            ),
          ],
          const SizedBox(height: 24),
          for (final plan in Plan.values) ...[
            _PlanCard(
              plan: plan,
              current: plan == active,
              busy: _busy == plan,
              onChoose: _busy == null ? () => _choose(plan) : null,
            ),
            const SizedBox(height: 12),
          ],
          const SizedBox(height: 8),
          Text(
            'Paiement par mobile money — Orange Money, Wave, MTN, Moov — sur la page sécurisée de notre prestataire FedaPay. SynerZam ne voit jamais votre code.',
            style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground),
          ),
          const SizedBox(height: 8),
          Text(
            'Il n’y a pas de prélèvement automatique : chaque mois se paie séparément. Sans renouvellement, vos documents restent lisibles ; vous ne pouvez simplement plus en ajouter au-delà de ${Plan.gratuit.limit} documents personnels.',
            style: context.text.bodySmall?.copyWith(color: context.colors.mutedForeground),
          ),
        ],
      ),
    );
  }
}

class _PlanCard extends StatelessWidget {
  const _PlanCard({required this.plan, required this.current, required this.busy, required this.onChoose});

  final Plan plan;
  final bool current;
  final bool busy;
  final VoidCallback? onChoose;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Panel(
      color: current ? colors.primarySoft : null,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(plan.label, style: context.text.titleMedium),
              const Spacer(),
              if (current)
                Tag(label: 'Votre offre', color: colors.primaryStrong, background: colors.card)
              else
                Text(
                  plan.isPaid ? '${plan.price} FCFA / mois' : 'Gratuit',
                  style: context.text.titleSmall?.copyWith(color: colors.mutedForeground),
                ),
            ],
          ),
          const SizedBox(height: 4),
          Text(plan.tagline, style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
          const SizedBox(height: 10),
          Row(
            children: [
              Icon(Icons.lock_person_outlined, size: 16, color: colors.primaryStrong),
              const SizedBox(width: 8),
              Text(
                plan.limit == null ? 'Documents sans limite' : '${plan.limit} documents personnels',
                style: context.text.bodyMedium,
              ),
            ],
          ),
          if (plan.isPaid) ...[
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: current
                  ? OutlinedButton(
                      onPressed: busy ? null : onChoose,
                      child: Text(busy ? 'Ouverture…' : 'Prolonger d’un mois'),
                    )
                  : FilledButton(
                      onPressed: busy ? null : onChoose,
                      child: Text(busy ? 'Ouverture…' : 'Choisir — ${plan.price} FCFA'),
                    ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Jauge de la bibliothèque personnelle : ce qui est utilisé, ce qui reste.
class MembershipQuotaBar extends StatelessWidget {
  const MembershipQuotaBar({super.key, required this.quota, this.padding = const EdgeInsets.fromLTRB(20, 8, 20, 0)});

  final PersonalQuota quota;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final full = quota.isFull;
    return Padding(
      padding: padding,
      child: Panel(
        color: colors.surface,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(Icons.workspace_premium_outlined, size: 18, color: colors.primaryStrong),
                const SizedBox(width: 8),
                Text('Offre ${quota.plan.label}', style: context.text.titleSmall),
                const Spacer(),
                Text(
                  quota.limit == null ? '${quota.used} documents' : '${quota.used} / ${quota.limit}',
                  style: context.text.bodySmall?.copyWith(color: full ? colors.destructive : colors.mutedForeground),
                ),
              ],
            ),
            if (quota.limit != null) ...[
              const SizedBox(height: 10),
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: quota.share,
                  minHeight: 6,
                  backgroundColor: colors.muted,
                  valueColor: AlwaysStoppedAnimation(full ? colors.destructive : colors.primary),
                ),
              ),
            ],
            const SizedBox(height: 10),
            Text(
              full
                  ? 'Bibliothèque pleine : vos documents restent lisibles, mais vous ne pouvez plus en ajouter.'
                  : 'Publier ou partager avec un code reste gratuit et sans limite.',
              style: context.text.bodySmall?.copyWith(color: colors.mutedForeground),
            ),
          ],
        ),
      ),
    );
  }
}
