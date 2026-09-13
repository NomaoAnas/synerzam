import 'package:flutter/widgets.dart';
import 'package:synerzam/core/presentation/widgets/feedback.dart';
import 'package:url_launcher/url_launcher.dart';

/// Ouvre un lien dans l'application adaptée : navigateur, YouTube, messagerie.
Future<void> openExternal(BuildContext context, String url) async {
  final uri = Uri.tryParse(url.trim());
  var opened = false;
  if (uri != null) {
    try {
      opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      opened = false;
    }
  }
  if (!opened && context.mounted) showMessage(context, 'Ce lien ne peut pas être ouvert.', isError: true);
}
