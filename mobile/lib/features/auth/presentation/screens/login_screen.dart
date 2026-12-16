import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/presentation/widgets/common.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/providers/library_providers.dart';
import 'package:synerzam/features/library/presentation/widgets/document_thumb.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Connexion : email et mot de passe, ou Google.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key, this.from});

  /// Page à rouvrir après la connexion (publier, modifier…).
  final String? from;

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _busy = false;
  bool _left = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _run(Future<AuthSession?> Function() action) async {
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      final session = await action();
      if (mounted) _leave(session);
    } catch (error) {
      if (mounted) setState(() => _error = describeError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  /// Quitte l'écran une fois connecté, une seule fois : par la fin de l'appel,
  /// ou par la session, quand Android rend la main à l'application après la
  /// page Google sans que l'appel ne se termine.
  ///
  /// La sortie attend la fin de l'image en cours : le changement de session
  /// rafraîchit aussi le routeur, qui rejouerait sinon l'adresse de cet écran
  /// juste après le retour, et la connexion réapparaîtrait.
  void _leave(AuthSession? session) {
    if (_left) return;
    _left = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (session is ProfileRequired) {
        context.go(Routes.completeProfile);
      } else if (widget.from != null) {
        context.go(widget.from!);
      } else if (context.canPop()) {
        context.pop();
      } else {
        context.go(Routes.home);
      }
    });
  }

  Future<void> _signIn() => _run(() async {
        await ref.read(signInWithEmailProvider).call(email: _email.text, password: _password.text);
        return null;
      });

  Future<void> _google() => _run(() => ref.read(signInWithGoogleProvider).call());

  Future<void> _forgotPassword() async {
    final email = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => _ResetSheet(initialEmail: _email.text),
    );
    if (email == null || !mounted) return;
    try {
      await ref.read(sendPasswordResetProvider).call(email);
      if (mounted) showMessage(context, t('Un lien de réinitialisation a été envoyé à {0}.', [email]));
    } catch (error) {
      if (mounted) showError(context, error);
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final documents = ref.watch(libraryProvider).value;

    ref.listen(sessionProvider, (_, next) {
      final session = next.value;
      if (session is SignedIn || session is ProfileRequired) _leave(session);
    });

    return Scaffold(
      body: SingleChildScrollView(
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Stack(
              children: [
                _DocumentWall(documents: documents),
                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
                    child: AppIconButton(
                      tooltip: t('Fermer'),
                      filled: true,
                      onPressed: () => context.canPop() ? context.pop() : context.go(Routes.home),
                      icon: Icons.close_rounded,
                    ),
                  ),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 0, 24, 16),
              child: AutofillGroup(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Align(alignment: Alignment.centerLeft, child: SynerZamLogo(size: 26)),
                    const SizedBox(height: 12),
                    Text(t('Bon retour parmi nous'), style: context.text.headlineMedium),
                    const SizedBox(height: 4),
                    Text(
                      t('Retrouvez vos documents et votre Studio.'),
                      style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground),
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _email,
                      keyboardType: TextInputType.emailAddress,
                      textInputAction: TextInputAction.next,
                      autofillHints: const [AutofillHints.email],
                      autocorrect: false,
                      decoration: InputDecoration(labelText: t('Adresse email'), prefixIcon: Icon(Icons.mail_outline_rounded)),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _password,
                      obscureText: _obscure,
                      textInputAction: TextInputAction.done,
                      autofillHints: const [AutofillHints.password],
                      onSubmitted: (_) => _signIn(),
                      decoration: InputDecoration(
                        labelText: t('Mot de passe'),
                        prefixIcon: const Icon(Icons.lock_outline_rounded),
                        suffixIcon: IconButton(
                          tooltip: _obscure ? t('Afficher') : t('Masquer'),
                          onPressed: () => setState(() => _obscure = !_obscure),
                          icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Align(
                        alignment: Alignment.centerRight,
                        child: AppButton.ghost(
                          label: t('Mot de passe oublié ?'),
                          size: AppButtonSize.small,
                          onPressed: _forgotPassword,
                        ),
                      ),
                    ),
                    AnimatedSize(
                      duration: Motion.medium,
                      curve: Motion.curve,
                      child: _error == null
                          ? const SizedBox(width: double.infinity)
                          : Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: Container(
                                padding: const EdgeInsets.all(12),
                                decoration: BoxDecoration(
                                  color: colors.destructive.withValues(alpha: .08),
                                  borderRadius: BorderRadius.circular(Radii.md),
                                ),
                                child: Row(
                                  children: [
                                    Icon(Icons.error_outline_rounded, color: colors.destructive, size: 20),
                                    const SizedBox(width: 10),
                                    Expanded(
                                      child: Text(_error!, style: context.text.bodyMedium?.copyWith(color: colors.destructive)),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                    ),
                    AppButton(
                      label: t('Se connecter'),
                      trailingIcon: Icons.arrow_forward_rounded,
                      expand: true,
                      loading: _busy,
                      onPressed: _signIn,
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: [
                        const Expanded(child: Divider()),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Text(t('ou'), style: context.text.bodySmall?.copyWith(color: colors.mutedForeground)),
                        ),
                        const Expanded(child: Divider()),
                      ],
                    ),
                    const SizedBox(height: 14),
                    AppButton.secondary(
                      label: t('Continuer avec Google'),
                      leading: const _GoogleMark(),
                      expand: true,
                      onPressed: _busy ? null : _google,
                    ),
                    const SizedBox(height: 10),
                    Wrap(
                      alignment: WrapAlignment.center,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(t('Pas encore de compte ?'), style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground)),
                        AppButton.ghost(
                          label: t('Créer un compte'),
                          size: AppButtonSize.small,
                          onPressed: () => context.pushReplacement(Routes.register),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Bandeau de documents qui glisse lentement : la bibliothèque, en vitrine.
/// Assez bas pour que tout le formulaire tienne sur l'écran d'un téléphone.
class _DocumentWall extends StatefulWidget {
  const _DocumentWall({required this.documents});

  final List<LibraryDocument>? documents;

  @override
  State<_DocumentWall> createState() => _DocumentWallState();
}

class _DocumentWallState extends State<_DocumentWall> with SingleTickerProviderStateMixin {
  // Très lent : on doit à peine le voir bouger.
  late final _controller = AnimationController(vsync: this, duration: const Duration(seconds: 120))..repeat();

  static const _height = 136.0;
  static const _width = 62.0;
  static const _gap = 10.0;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final documents = widget.documents ?? const [];
    final top = MediaQuery.paddingOf(context).top;

    if (documents.length < 4) {
      return Container(
        height: 96 + top,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [colors.primarySoft, colors.background],
          ),
        ),
      );
    }

    final first = documents.take(10).toList();
    final second = documents.skip(10).take(10).toList();
    final rows = [first, second.length >= 4 ? second : first.reversed.toList()];

    return SizedBox(
      height: _height + top,
      child: ShaderMask(
        blendMode: BlendMode.dstIn,
        shaderCallback: (bounds) => const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Colors.black, Colors.black, Colors.transparent],
          stops: [0, .5, 1],
        ).createShader(bounds),
        child: ClipRect(
          child: Transform.rotate(
            angle: -.05,
            child: OverflowBox(
              maxWidth: double.infinity,
              maxHeight: double.infinity,
              alignment: Alignment.topLeft,
              child: AnimatedBuilder(
                animation: _controller,
                builder: (context, _) => Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(height: top + 6),
                    for (final (index, row) in rows.indexed) ...[
                      _row(row, index.isEven ? _controller.value : 1 - _controller.value, index * 30.0),
                      const SizedBox(height: _gap),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _row(List<LibraryDocument> documents, double progress, double offset) {
    final span = documents.length * (_width + _gap);
    return Transform.translate(
      offset: Offset(-offset - progress * span, 0),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          for (final document in [...documents, ...documents, ...documents])
            Padding(
              padding: const EdgeInsets.only(right: _gap),
              child: DocumentThumb(document: document, width: _width, showBadges: false),
            ),
        ],
      ),
    );
  }
}

class _GoogleMark extends StatelessWidget {
  const _GoogleMark();

  @override
  Widget build(BuildContext context) => Container(
        width: 20,
        height: 20,
        alignment: Alignment.center,
        child: Text(
          'G',
          style: TextStyle(
            fontSize: 17,
            fontWeight: FontWeight.w800,
            foreground: Paint()
              ..shader = const LinearGradient(
                colors: [Color(0xFF4285F4), Color(0xFF34A853), Color(0xFFFBBC05), Color(0xFFEA4335)],
              ).createShader(const Rect.fromLTWH(0, 0, 20, 20)),
          ),
        ),
      );
}

class _ResetSheet extends StatefulWidget {
  const _ResetSheet({required this.initialEmail});

  final String initialEmail;

  @override
  State<_ResetSheet> createState() => _ResetSheetState();
}

class _ResetSheetState extends State<_ResetSheet> {
  late final _email = TextEditingController(text: widget.initialEmail);

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.fromLTRB(20, 0, 20, 20 + MediaQuery.viewInsetsOf(context).bottom),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(t('Mot de passe oublié'), style: context.text.titleLarge),
            const SizedBox(height: 6),
            Text(
              t('Nous vous envoyons un lien pour en choisir un nouveau.'),
              style: context.text.bodyMedium?.copyWith(color: context.colors.mutedForeground),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _email,
              autofocus: true,
              keyboardType: TextInputType.emailAddress,
              decoration: InputDecoration(labelText: t('Adresse email'), prefixIcon: Icon(Icons.mail_outline_rounded)),
            ),
            const SizedBox(height: 16),
            AppButton(
              label: t('Envoyer le lien'),
              icon: Icons.send_rounded,
              expand: true,
              onPressed: () => Navigator.pop(context, _email.text.trim()),
            ),
          ],
        ),
      );
}
