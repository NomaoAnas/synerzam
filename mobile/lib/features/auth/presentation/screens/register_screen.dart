import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/app/routes.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/widgets/profile_fields.dart';
import 'package:synerzam/core/i18n/i18n.dart';

/// Inscription en trois étapes, une question par écran :
/// le profil, puis l'identité, puis le genre et le mot de passe.
class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key});

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  static List<(String, String)> get _steps => [
    (t('Vous êtes…'), t('Pour vous proposer les documents qui vous correspondent.')),
    (t('Faisons connaissance'), t('Votre nom apparaîtra sur les documents que vous partagez.')),
    (t('Dernière étape'), t('Choisissez un mot de passe pour protéger votre compte.')),
  ];

  static final _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  int _step = 0;
  bool _forward = true;
  UserRole? _role;
  String _level = '';
  String? _gender;
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _obscure = true;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    for (final controller in [_firstName, _lastName, _email, _password, _confirm]) {
      controller.dispose();
    }
    super.dispose();
  }

  /// Ce qui manque pour passer à l'étape suivante, ou `null`.
  String? _missing() => switch (_step) {
        0 when _role == null => t('Choisissez votre profil'),
        0 when _role != UserRole.teacher && _level.isEmpty => t('Sélectionnez votre niveau'),
        1 when _firstName.text.trim().isEmpty => t('Indiquez votre prénom'),
        1 when _lastName.text.trim().isEmpty => t('Indiquez votre nom'),
        1 when !_emailPattern.hasMatch(_email.text.trim()) => t('Adresse email invalide'),
        2 when _gender == null => t('Sélectionnez votre genre'),
        2 when _password.text.length < 6 => t('Le mot de passe doit contenir au moins 6 caractères'),
        2 when _confirm.text != _password.text => t('Les mots de passe ne correspondent pas'),
        _ => null,
      };

  void _go(int step) => setState(() {
        _forward = step > _step;
        _step = step;
        _error = null;
      });

  Future<void> _next() async {
    final missing = _missing();
    if (missing != null) return setState(() => _error = missing);
    if (_step < _steps.length - 1) return _go(_step + 1);

    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await ref.read(registerProvider).call(RegistrationData(
            email: _email.text,
            password: _password.text,
            profile: ProfileData(
              role: _role!,
              firstName: _firstName.text,
              lastName: _lastName.text,
              gender: _gender!,
              studyLevel: _role == UserRole.teacher ? '' : _level,
            ),
          ));
      if (!mounted) return;
      // Après l'image en cours : le routeur, rafraîchi par la nouvelle session,
      // rejouerait sinon l'adresse de cet écran (voir LoginScreen._leave).
      // Le compte attend la confirmation de son adresse, comme sur le site.
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) context.go(Routes.verifyEmail);
      });
    } catch (error) {
      if (mounted) setState(() => _error = describeError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final (title, subtitle) = _steps[_step];

    return PopScope(
      canPop: _step == 0,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop) _go(_step - 1);
      },
      child: Scaffold(
        appBar: AppBar(
          leading: Center(
            child: AppIconButton(
              tooltip: _step == 0 ? t('Fermer') : t('Retour'),
              icon: _step == 0 ? Icons.close_rounded : Icons.arrow_back_rounded,
              onPressed: () => _step == 0
                  ? (context.canPop() ? context.pop() : context.go(Routes.home))
                  : _go(_step - 1),
            ),
          ),
          title: Text(t('Étape {0} sur {1}', [_step + 1, _steps.length]), style: context.text.titleSmall),
        ),
        body: Column(
          children: [
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24),
              child: Row(
                children: [
                  for (var index = 0; index < _steps.length; index++) ...[
                    if (index > 0) const SizedBox(width: 6),
                    Expanded(
                      child: AnimatedContainer(
                        duration: Motion.slow,
                        curve: Motion.curve,
                        height: 4,
                        decoration: BoxDecoration(
                          color: index <= _step ? colors.primary : colors.muted,
                          borderRadius: BorderRadius.circular(999),
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
            Expanded(
              child: AnimatedSwitcher(
                duration: Motion.medium,
                switchInCurve: Motion.curve,
                switchOutCurve: Curves.easeIn,
                transitionBuilder: (child, animation) {
                  final incoming = child.key == ValueKey(_step);
                  final direction = (_forward == incoming) ? 1.0 : -1.0;
                  return FadeTransition(
                    opacity: animation,
                    child: SlideTransition(
                      position: Tween(begin: Offset(.08 * direction, 0), end: Offset.zero).animate(animation),
                      child: child,
                    ),
                  );
                },
                child: ListView(
                  key: ValueKey(_step),
                  padding: const EdgeInsets.fromLTRB(24, 28, 24, 24),
                  keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                  children: [
                    Text(title, style: context.text.headlineMedium),
                    const SizedBox(height: 6),
                    Text(subtitle, style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground)),
                    const SizedBox(height: 24),
                    ..._fields(),
                  ],
                ),
              ),
            ),
            SafeArea(
              top: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 8, 24, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    AnimatedSize(
                      duration: Motion.medium,
                      child: _error == null
                          ? const SizedBox(width: double.infinity)
                          : Padding(
                              padding: const EdgeInsets.only(bottom: 12),
                              child: Text(
                                _error!,
                                textAlign: TextAlign.center,
                                style: context.text.bodyMedium?.copyWith(color: colors.destructive),
                              ),
                            ),
                    ),
                    AppButton(
                      label: _step == _steps.length - 1 ? t('Créer mon compte') : t('Continuer'),
                      trailingIcon: _step == _steps.length - 1 ? Icons.check_rounded : Icons.arrow_forward_rounded,
                      expand: true,
                      loading: _busy,
                      onPressed: _next,
                    ),
                    const SizedBox(height: 6),
                    Wrap(
                      alignment: WrapAlignment.center,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      children: [
                        Text(t('Déjà un compte ?'), style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground)),
                        AppButton.ghost(
                          label: t('Se connecter'),
                          size: AppButtonSize.small,
                          onPressed: () => context.pushReplacement(Routes.login),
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

  List<Widget> _fields() => switch (_step) {
        0 => [
            RolePicker(
              value: _role,
              onChanged: (role) => setState(() {
                _role = role;
                _level = '';
                _error = null;
              }),
            ),
            if (_role != null) ...[
              const SizedBox(height: 12),
              LevelPicker(role: _role!, value: _level, onChanged: (level) => setState(() => _level = level)),
            ],
          ],
        1 => [
            TextField(
              controller: _firstName,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.givenName],
              decoration: InputDecoration(labelText: t('Prénom')),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _lastName,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.familyName],
              decoration: InputDecoration(labelText: t('Nom')),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _email,
              keyboardType: TextInputType.emailAddress,
              autocorrect: false,
              textInputAction: TextInputAction.done,
              autofillHints: const [AutofillHints.email],
              onSubmitted: (_) => _next(),
              decoration: InputDecoration(labelText: t('Adresse email'), prefixIcon: Icon(Icons.mail_outline_rounded)),
            ),
          ],
        _ => [
            Text(t('GENRE'), style: context.text.labelSmall?.copyWith(color: context.colors.mutedForeground)),
            const SizedBox(height: 10),
            GenderPicker(value: _gender, onChanged: (gender) => setState(() => _gender = gender)),
            const SizedBox(height: 22),
            TextField(
              controller: _password,
              obscureText: _obscure,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.newPassword],
              decoration: InputDecoration(
                labelText: t('Mot de passe'),
                helperText: t('6 caractères minimum'),
                prefixIcon: const Icon(Icons.lock_outline_rounded),
                suffixIcon: IconButton(
                  tooltip: _obscure ? t('Afficher') : t('Masquer'),
                  onPressed: () => setState(() => _obscure = !_obscure),
                  icon: Icon(_obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined),
                ),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _confirm,
              obscureText: _obscure,
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _next(),
              decoration: InputDecoration(labelText: t('Confirmer le mot de passe'), prefixIcon: Icon(Icons.lock_outline_rounded)),
            ),
          ],
      };
}
