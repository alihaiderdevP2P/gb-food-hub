import 'package:flutter/material.dart';
import 'package:gb_foodhub/core/layout/responsive_content.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/core/widgets/offline_banner.dart';

class ShellScaffold extends StatelessWidget {
  const ShellScaffold({
    required this.child,
    required this.index,
    required this.onTap,
    this.drawer,
    super.key,
  });

  final Widget child;
  final int index;
  final ValueChanged<int> onTap;
  final Widget? drawer;

  @override
  Widget build(BuildContext context) {
    final wide = isWideLayout(context);
    final bottomInset = wide ? 20.0 : 12.0;

    return Scaffold(
      drawer: drawer,
      body: SafeArea(
        bottom: false,
        child: Align(
          alignment: Alignment.topCenter,
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 960),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const OfflineBanner(),
                Expanded(child: child),
              ],
            ),
          ),
        ),
      ),
      bottomNavigationBar: Padding(
        padding: EdgeInsets.fromLTRB(16, 0, 16, bottomInset),
        child: DecoratedBox(
          decoration: BoxDecoration(
            color: Theme.of(context).colorScheme.surface,
            borderRadius: BorderRadius.circular(28),
            boxShadow: const [BoxShadow(color: Color(0x14000000), blurRadius: 28)],
          ),
          child: NavigationBar(
            selectedIndex: index,
            onDestinationSelected: onTap,
            backgroundColor: Colors.transparent,
            indicatorColor: const Color(0xFFFFDFC7),
            labelBehavior: wide ? NavigationDestinationLabelBehavior.alwaysShow : NavigationDestinationLabelBehavior.onlyShowSelected,
            destinations: const [
              NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home, color: AppColors.burnt), label: 'Home'),
              NavigationDestination(icon: Icon(Icons.search), label: 'Search'),
              NavigationDestination(icon: Icon(Icons.receipt_long_outlined), label: 'Orders'),
              NavigationDestination(icon: Icon(Icons.favorite_border), selectedIcon: Icon(Icons.favorite, color: AppColors.burnt), label: 'Favorites'),
              NavigationDestination(icon: Icon(Icons.person_outline), selectedIcon: Icon(Icons.person, color: AppColors.burnt), label: 'Profile'),
            ],
          ),
        ),
      ),
    );
  }
}
