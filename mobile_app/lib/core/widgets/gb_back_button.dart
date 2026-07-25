import 'package:flutter/material.dart';
import 'package:gb_foodhub/core/routing/navigation_helpers.dart';

class GbBackButton extends StatelessWidget {
  const GbBackButton(
      {this.fallback = '/', this.popIfPossible = true, super.key});

  final String fallback;
  final bool popIfPossible;

  @override
  Widget build(BuildContext context) => IconButton(
        icon: const Icon(Icons.arrow_back),
        onPressed: () => navigateBack(
          context,
          fallback: fallback,
          popIfPossible: popIfPossible,
        ),
      );
}
