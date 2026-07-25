import 'package:flutter/material.dart';

class ResponsiveContent extends StatelessWidget {
  const ResponsiveContent({
    required this.child,
    this.maxWidth = 720,
    this.padding,
    super.key,
  });

  final Widget child;
  final double maxWidth;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    final horizontal = width >= 900 ? 32.0 : width >= 600 ? 24.0 : 16.0;

    return Align(
      alignment: Alignment.topCenter,
      child: ConstrainedBox(
        constraints: BoxConstraints(maxWidth: maxWidth),
        child: Padding(
          padding: padding ?? EdgeInsets.symmetric(horizontal: horizontal),
          child: child,
        ),
      ),
    );
  }
}

double responsiveCardWidth(BuildContext context, {double fraction = 0.78}) {
  final width = MediaQuery.sizeOf(context).width;
  if (width >= 1200) return 360;
  if (width >= 900) return 340;
  if (width >= 600) return 300;
  return width * fraction;
}

bool isWideLayout(BuildContext context) => MediaQuery.sizeOf(context).width >= 900;

double responsivePadding(BuildContext context) {
  final width = MediaQuery.sizeOf(context).width;
  if (width >= 900) return 32;
  if (width >= 600) return 24;
  return 16;
}
