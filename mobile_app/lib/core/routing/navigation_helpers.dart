import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

/// Pops the route stack when possible; otherwise navigates to [fallback] (home by default).
void navigateBack(BuildContext context,
    {String fallback = '/', bool popIfPossible = true}) {
  if (popIfPossible && context.canPop()) {
    context.pop();
  } else {
    context.go(fallback);
  }
}
