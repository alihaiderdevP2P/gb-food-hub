import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:gb_foodhub/features/cart/presentation/cart_providers.dart';
import 'package:go_router/go_router.dart';

class AppDrawer extends ConsumerWidget {
  const AppDrawer({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(currentProfileProvider).valueOrNull;
    final signedIn = ref.watch(isSignedInProvider);

    return Drawer(
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('GB FoodHub', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: AppColors.burnt)),
                  const SizedBox(height: 8),
                  Text(profile?.fullName ?? 'Guest', style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text(profile?.email ?? 'Sign in to order food'),
                ],
              ),
            ),
            _DrawerTile(icon: Icons.home_outlined, label: 'Home', onTap: () => _go(context, '/')),
            _DrawerTile(icon: Icons.search, label: 'Search Food', onTap: () => _go(context, '/search')),
            _DrawerTile(icon: Icons.receipt_long_outlined, label: 'My Orders', onTap: () => _go(context, '/orders')),
            _DrawerTile(icon: Icons.favorite_border, label: 'Favorites', onTap: () => _go(context, '/favorites')),
            _DrawerTile(icon: Icons.person_outline, label: 'Profile', onTap: () => _go(context, '/profile')),
            _DrawerTile(icon: Icons.location_on_outlined, label: 'Addresses', onTap: () => _push(context, '/addresses')),
            const Divider(),
            if (!signedIn)
              _DrawerTile(icon: Icons.login, label: 'Login / Register', onTap: () => _go(context, '/login'))
            else
              _DrawerTile(
                icon: Icons.logout,
                label: 'Logout',
                onTap: () async {
                  await ref.read(authRepositoryProvider).signOut();
                  ref.invalidate(currentProfileProvider);
                  if (context.mounted) _go(context, '/login');
                },
              ),
          ],
        ),
      ),
    );
  }

  void _go(BuildContext context, String path) {
    Navigator.of(context).pop();
    context.go(path);
  }

  void _push(BuildContext context, String path) {
    Navigator.of(context).pop();
    context.push(path);
  }
}

class _DrawerTile extends StatelessWidget {
  const _DrawerTile({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => ListTile(
        leading: Icon(icon, color: AppColors.burnt),
        title: Text(label),
        onTap: onTap,
      );
}

class CartIconButton extends ConsumerWidget {
  const CartIconButton({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(cartProvider.select((cart) => cart.itemCount));

    return Stack(
      clipBehavior: Clip.none,
      children: [
        IconButton(
          icon: const Icon(Icons.shopping_bag_outlined),
          onPressed: () => context.push('/cart'),
        ),
        if (count > 0)
          Positioned(
            right: 6,
            top: 6,
            child: Container(
              padding: const EdgeInsets.all(4),
              decoration: const BoxDecoration(color: AppColors.orange, shape: BoxShape.circle),
              constraints: const BoxConstraints(minWidth: 18, minHeight: 18),
              child: Text(
                '$count',
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800),
              ),
            ),
          ),
      ],
    );
  }
}
