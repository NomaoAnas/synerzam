import 'package:flutter/material.dart';
import 'package:synerzam/core/presentation/widgets/buttons.dart';
import 'package:synerzam/features/library/domain/entities/library_document.dart';
import 'package:synerzam/features/library/presentation/labels.dart';

/// Choix de la diffusion : public, ou privé avec un code d'accès.
class VisibilityPicker extends StatelessWidget {
  const VisibilityPicker({super.key, required this.value, required this.onChanged});

  final DocumentVisibility value;
  final ValueChanged<DocumentVisibility> onChanged;

  @override
  Widget build(BuildContext context) => Column(
        children: [
          for (final visibility in DocumentVisibility.values)
            SelectableRow(
              icon: visibility.icon,
              title: visibility.label,
              detail: visibility.description,
              selected: value == visibility,
              onTap: () => onChanged(visibility),
            ),
        ],
      );
}
