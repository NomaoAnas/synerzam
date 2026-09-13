import 'package:flutter/material.dart';
import 'package:synerzam/core/theme/app_theme.dart';
import 'package:synerzam/features/library/presentation/labels.dart';

/// Motif de signalement choisi, précisé au besoin ; `null` si l'utilisateur renonce.
Future<String?> showReportSheet(BuildContext context) => showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => const _ReportSheet(),
    );

class _ReportSheet extends StatefulWidget {
  const _ReportSheet();

  @override
  State<_ReportSheet> createState() => _ReportSheetState();
}

class _ReportSheetState extends State<_ReportSheet> {
  String? _reason;
  final _details = TextEditingController();

  @override
  void dispose() {
    _details.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    return Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text('Signaler ce document', style: context.text.titleLarge),
            const SizedBox(height: 4),
            Text(
              'Votre signalement reste anonyme pour l’auteur.',
              style: context.text.bodyMedium?.copyWith(color: colors.mutedForeground),
            ),
            const SizedBox(height: 16),
            for (final reason in reportReasons)
              ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                title: Text(reason),
                trailing: AnimatedSwitcher(
                  duration: Motion.quick,
                  child: _reason == reason
                      ? Icon(Icons.check_circle_rounded, color: colors.primary, key: const ValueKey(true))
                      : Icon(Icons.circle_outlined, color: colors.input, key: const ValueKey(false)),
                ),
                onTap: () => setState(() => _reason = reason),
              ),
            const SizedBox(height: 8),
            TextField(
              controller: _details,
              maxLines: 3,
              minLines: 2,
              textCapitalization: TextCapitalization.sentences,
              decoration: const InputDecoration(hintText: 'Précisions (facultatif)'),
            ),
            const SizedBox(height: 16),
            SizedBox(
              width: double.infinity,
              child: FilledButton(
                onPressed: _reason == null
                    ? null
                    : () {
                        final details = _details.text.trim();
                        Navigator.pop(context, details.isEmpty ? _reason : '$_reason : $details');
                      },
                child: const Text('Envoyer le signalement'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
