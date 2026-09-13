import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:synerzam/app/di.dart';
import 'package:synerzam/core/error/failure.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/auth/domain/entities/app_user.dart';
import 'package:synerzam/features/auth/presentation/providers/session_providers.dart';
import 'package:synerzam/features/auth/presentation/widgets/profile_fields.dart';

/// Première connexion avec Google : on complète le profil SynerZam.
class CompleteProfileScreen extends ConsumerStatefulWidget {
  const CompleteProfileScreen({super.key});

  @override
  ConsumerState<CompleteProfileScreen> createState() => _CompleteProfileScreenState();
}

class _CompleteProfileScreenState extends ConsumerState<CompleteProfileScreen> {
  late final ProfileRequired? _session = switch (ref.read(sessionProvider).value) {
    ProfileRequired session => session,
    _ => null,
  };
  late final _firstName = TextEditingController(text: _session?.firstName ?? '');
  late final _lastName = TextEditingController(text: _session?.lastName ?? '');
  UserRole? _role;
  String _level = '';
  String? _gender;
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_role == null) return setState(() => _error = 'Choisissez votre profil');
    FocusScope.of(context).unfocus();
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      // La session passe à « connecté » : le routeur quitte cet écran de lui-même.
      await ref.read(completeProfileProvider).call(ProfileData(
            role: _role!,
            firstName: _firstName.text,
            lastName: _lastName.text,
            gender: _gender ?? '',
            studyLevel: _role == UserRole.teacher ? '' : _level,
          ));
    } catch (error) {
      if (mounted) setState(() => _error = describeError(error));
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: false,
        actions: [
          TextButton(
            onPressed: _busy ? null : () => ref.read(signOutProvider).call(),
            style: TextButton.styleFrom(foregroundColor: colors.mutedForeground),
            child: const Text('Utiliser un autre compte'),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 24),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        children: [
          Text('Bienvenue !', style: context.text.headlineMedium),
          const SizedBox(height: 6),
          Text(
            'Quelques informations pour terminer${_session?.email.isNotEmpty == true ? ' la création du compte ${_session!.email}' : ''}.',
            style: context.text.bodyLarge?.copyWith(color: colors.mutedForeground),
          ),
          const SizedBox(height: 24),
          RolePicker(
            value: _role,
            compact: true,
            onChanged: (role) => setState(() {
              _role = role;
              _level = '';
            }),
          ),
          if (_role != null) ...[
            const SizedBox(height: 8),
            LevelPicker(role: _role!, value: _level, onChanged: (level) => setState(() => _level = level)),
          ],
          const SizedBox(height: 22),
          TextField(
            controller: _firstName,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(labelText: 'Prénom'),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _lastName,
            textCapitalization: TextCapitalization.words,
            decoration: const InputDecoration(labelText: 'Nom'),
          ),
          const SizedBox(height: 22),
          Text('GENRE', style: context.text.labelSmall?.copyWith(color: colors.mutedForeground)),
          const SizedBox(height: 10),
          GenderPicker(value: _gender, onChanged: (gender) => setState(() => _gender = gender)),
          const SizedBox(height: 24),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(_error!, textAlign: TextAlign.center, style: context.text.bodyMedium?.copyWith(color: colors.destructive)),
            ),
          FilledButton(
            onPressed: _busy ? null : _submit,
            child: _busy
                ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.4))
                : const Text('Terminer'),
          ),
        ],
      ),
    );
  }
}
