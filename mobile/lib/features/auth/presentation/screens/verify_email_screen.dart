import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Compte créé par email : un dernier pas avant de publier, comme sur le site.
///
/// L'adresse se confirme en ouvrant le lien reçu ; en revenant dans
/// l'application, l'état est relu et le routeur ouvre le studio de lui-même.
class VerifyEmailScreen extends ConsumerStatefulWidget {
  const VerifyEmailScreen({super.key});

  @override
  ConsumerState<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

class _VerifyEmailScreenState extends ConsumerState<VerifyEmailScreen> with WidgetsBindingObserver {
  /// Délai avant de pouvoir renvoyer un lien, comme sur le site.
  static const _cooldownSeconds = 60;

  bool _checking = false;
  bool _sending = false;
  int _cooldown = 0;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    _timer?.cancel();
    super.dispose();
  }

  /// De retour de la boîte mail : on relit l'état sans attendre un geste.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) _check(silent: true);
  }

  Future<void> _check({bool silent = false}) async {
    if (_checking) return;
    setState(() => _checking = true);
    try {
      await ref.read(refreshEmailVerificationProvider).call();
      if (!mounted || silent) return;
      final session = ref.read(sessionProvider).value;
      if (session is SignedIn && !session.emailVerified) {
        showMessage(context, t('Pas encore confirmée : touchez le lien reçu par email.'));
      }
    } catch (error) {
      if (mounted && !silent) showError(context, error);
    } finally {
      if (mounted) setState(() => _checking = false);
    }
  }

  Future<void> _resend() async {
    setState(() => _sending = true);
    try {
      await ref.read(sendEmailVerificationProvider).call();
      if (!mounted) return;
      showMessage(context, t('Un nouveau lien vient de partir.'));
      _startCooldown();
    } catch (error) {
      if (mounted) showError(context, error);
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  void _startCooldown() {
    _timer?.cancel();
    setState(() => _cooldown = _cooldownSeconds);
    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (!mounted || _cooldown <= 1) {
        timer.cancel();
        if (mounted) setState(() => _cooldown = 0);
        return;
      }
      setState(() => _cooldown--);
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final email = ref.watch(currentUserProvider)?.email ?? '';

    return Scaffold(
      appBar: AppBar(title: const SynerZamLogo(size: 28)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 16, 24, 32),
          children: [
            Container(
              width: 64,
              height: 64,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: colors.primarySoft, shape: BoxShape.circle),
              child: Icon(Icons.mark_email_unread_outlined, size: 30, color: colors.primary),
            ),
            const SizedBox(height: 20),
            Text(t('Vérifiez votre adresse email'), style: context.text.headlineSmall),
            const SizedBox(height: 8),
            Text(
              t('Un dernier pas avant de publier : confirmez que cette adresse est bien la vôtre.'),
              style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground, height: 1.45),
            ),
            const SizedBox(height: 20),
            Panel(
              color: colors.surface,
              child: Text.rich(
                TextSpan(
                  children: [
                    TextSpan(text: t('Nous avons envoyé un lien à ')),
                    TextSpan(text: email, style: const TextStyle(fontWeight: FontWeight.w700)),
                    TextSpan(text: t('. Ouvrez-le, puis revenez ici. Pensez à regarder dans les courriers indésirables.')),
                  ],
                ),
                style: context.text.bodyMedium?.copyWith(height: 1.5),
              ),
            ),
            const SizedBox(height: 24),
            AppButton(
              label: t('J’ai confirmé mon adresse'),
              icon: Icons.check_rounded,
              expand: true,
              loading: _checking,
              onPressed: _checking ? null : _check,
            ),
            const SizedBox(height: 10),
            AppButton.secondary(
              label: _cooldown > 0 ? t('Renvoyer le lien ({0} s)', [_cooldown]) : t('Renvoyer le lien'),
              icon: Icons.refresh_rounded,
              expand: true,
              loading: _sending,
              onPressed: _sending || _cooldown > 0 ? null : _resend,
            ),
            const SizedBox(height: 10),
            AppButton.ghost(
              label: t('Se déconnecter'),
              icon: Icons.logout_rounded,
              expand: true,
              onPressed: () => ref.read(signOutProvider).call(),
            ),
          ],
        ),
      ),
    );
  }
}
