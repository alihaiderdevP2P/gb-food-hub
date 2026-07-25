import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/core/layout/responsive_content.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/core/routing/navigation_helpers.dart';
import 'package:gb_foodhub/core/widgets/gb_back_button.dart';
import 'package:gb_foodhub/core/widgets/gb_button.dart';
import 'package:gb_foodhub/core/widgets/shell_scaffold.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:go_router/go_router.dart';

class ProfilePage extends ConsumerWidget {
  const ProfilePage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(currentProfileProvider);

    return ShellScaffold(
      index: 4,
      onTap: (i) {
        final paths = ['/', '/search', '/orders', '/favorites', '/profile'];
        context.go(paths[i]);
      },
      child: ResponsiveContent(
        padding: EdgeInsets.all(responsivePadding(context)),
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            const SizedBox(height: 56),
            profile.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (_, __) => const Card(
                child: Padding(
                  padding: EdgeInsets.all(28),
                  child: Text('Sign in to view your profile.'),
                ),
              ),
              data: (data) => Card(
                child: Padding(
                  padding: const EdgeInsets.all(28),
                  child: Column(
                    children: [
                      const CircleAvatar(
                          radius: 42, child: Icon(Icons.person, size: 42)),
                      Text(
                        data?.fullName ?? 'Guest',
                        style: const TextStyle(
                            fontSize: 24, fontWeight: FontWeight.w900),
                      ),
                      Text(data?.email ?? 'Not signed in'),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 24),
            const _NavTile('My Profile', Icons.person_outline, '/edit-profile'),
            const _NavTile('Order History', Icons.history, '/orders'),
            const _NavTile('Saved Restaurants', Icons.favorite, '/favorites'),
            const _NavTile(
                'Payment Methods', Icons.payments_outlined, '/checkout'),
            const _NavTile(
                'Address Management', Icons.location_on_outlined, '/addresses'),
            const _NavTile('Settings', Icons.settings_outlined, '/settings'),
            const _NavTile('Logout', Icons.logout, '/login', isLogout: true),
          ],
        ),
      ),
    );
  }
}

class _NavTile extends ConsumerWidget {
  const _NavTile(this.title, this.icon, this.path, {this.isLogout = false});
  final String title;
  final IconData icon;
  final String path;
  final bool isLogout;

  @override
  Widget build(BuildContext context, WidgetRef ref) => Card(
        child: ListTile(
          leading: Icon(icon, color: AppColors.burnt),
          title: Text(title),
          trailing: const Icon(Icons.chevron_right),
          onTap: () async {
            if (isLogout) {
              await ref.read(authRepositoryProvider).signOut();
              ref.invalidate(currentProfileProvider);
            }
            if (context.mounted) {
              if (isLogout || path == '/login') {
                context.go(path);
              } else {
                context.push(path);
              }
            }
          },
        ),
      );
}

class EditProfilePage extends ConsumerStatefulWidget {
  const EditProfilePage({super.key});

  @override
  ConsumerState<EditProfilePage> createState() => _EditProfilePageState();
}

class _EditProfilePageState extends ConsumerState<EditProfilePage> {
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    final profile =
        await ref.read(authRepositoryProvider).fetchCurrentProfile();
    if (!mounted || profile == null) return;
    _nameController.text = profile.fullName;
    _emailController.text = profile.email;
    _phoneController.text = profile.phone ?? '';
  }

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      await ref.read(authRepositoryProvider).updateProfile(
            fullName: _nameController.text.trim(),
            phone: _phoneController.text.trim(),
          );
      ref.invalidate(currentProfileProvider);
      if (mounted) context.pop();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          leading: const GbBackButton(),
          title: const Text('Edit Profile'),
        ),
        body: ResponsiveContent(
          maxWidth: 560,
          child: ListView(
            padding: const EdgeInsets.all(24),
            children: [
              TextField(
                controller: _nameController,
                decoration: const InputDecoration(
                    labelText: 'Full Name',
                    prefixIcon: Icon(Icons.person_outline)),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _emailController,
                readOnly: true,
                decoration: const InputDecoration(
                    labelText: 'Email Address',
                    prefixIcon: Icon(Icons.email_outlined)),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _phoneController,
                decoration: const InputDecoration(
                    labelText: 'Phone Number',
                    prefixIcon: Icon(Icons.phone_outlined)),
              ),
            ],
          ),
        ),
        bottomNavigationBar: Padding(
          padding: const EdgeInsets.all(24),
          child: GBButton(
              label: _saving ? 'Saving...' : 'Save Changes',
              onPressed: _saving ? null : _save),
        ),
      );
}

class ChangePasswordPage extends StatelessWidget {
  const ChangePasswordPage({super.key});

  @override
  Widget build(BuildContext context) => const _FormPage(
        title: 'Change Password',
        fields: [
          TextField(
              obscureText: true,
              decoration: InputDecoration(
                  labelText: 'Old Password',
                  prefixIcon: Icon(Icons.lock_outline))),
          SizedBox(height: 16),
          TextField(
              obscureText: true,
              decoration: InputDecoration(
                  labelText: 'New Password', prefixIcon: Icon(Icons.key))),
          SizedBox(height: 16),
          TextField(
              obscureText: true,
              decoration: InputDecoration(
                  labelText: 'Confirm New Password',
                  prefixIcon: Icon(Icons.verified_user_outlined))),
        ],
        button: 'Update Password',
      );
}

class AddressPage extends StatelessWidget {
  const AddressPage({super.key});

  @override
  Widget build(BuildContext context) => const _ListPage(
        title: 'Saved Addresses',
        children: [
          TextField(
              decoration: InputDecoration(
                  prefixIcon: Icon(Icons.search),
                  hintText: 'Search your addresses...')),
          Card(
              child: ListTile(
                  leading: Icon(Icons.home),
                  title: Text('Home'),
                  subtitle: Text('Haji Camp Road, Satellite Town, Skardu'))),
          Card(
              child: ListTile(
                  leading: Icon(Icons.work_outline),
                  title: Text('Office'),
                  subtitle: Text('GB IT Park, Main Airport Road'))),
          Card(
              child: ListTile(
                  leading: Icon(Icons.fitness_center),
                  title: Text('Power Gym'),
                  subtitle: Text('Yadgar Chowk, City Center'))),
        ],
      );
}

class SettingsPage extends StatelessWidget {
  const SettingsPage({super.key});

  @override
  Widget build(BuildContext context) => _ListPage(
        title: 'Settings',
        children: [
          const Card(
              child: ListTile(
                  title: Text('GB FoodHub'), subtitle: Text('Gilgit, PK'))),
          SwitchListTile(
              value: true,
              onChanged: (_) {},
              title: const Text('Notifications'),
              subtitle: const Text('Order updates and promos')),
          SwitchListTile(
              value: false,
              onChanged: (_) {},
              title: const Text('Dark Mode'),
              subtitle: const Text('Easy on the eyes')),
          SwitchListTile(
              value: true,
              onChanged: (_) {},
              title: const Text('Location Access'),
              subtitle: const Text('For faster delivery')),
          const Card(
              child: ListTile(
                  title: Text('App Language'), trailing: Text('English'))),
          const Card(
              child: ListTile(
                  title: Text('Account deletion option',
                      style: TextStyle(color: Colors.red)),
                  subtitle: Text('This action is permanent'))),
        ],
      );
}

class ReviewsPage extends StatelessWidget {
  const ReviewsPage({super.key});

  @override
  Widget build(BuildContext context) => _ListPage(
        title: 'Reviews & Ratings',
        children: [
          const Card(
              child: Padding(
                  padding: EdgeInsets.all(28),
                  child: Center(
                      child: Text('4.9\n★★★★★\nBased on 1.2k reviews',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                              fontSize: 28, fontWeight: FontWeight.w900))))),
          for (final name in ['Zahra Hussain', 'Ali Raza', 'Kamran Ahmed'])
            Card(
                child: ListTile(
                    title: Text(name,
                        style: const TextStyle(fontWeight: FontWeight.w800)),
                    subtitle: const Text(
                        '★★★★★\nThe local trout was cooked to perfection and delivery was fast.'))),
          GBButton(
              label: 'Write a Review',
              onPressed: () => context.push('/write-review')),
        ],
      );
}

class WriteReviewPage extends StatelessWidget {
  const WriteReviewPage({super.key});

  @override
  Widget build(BuildContext context) => const _FormPage(
        title: 'Write a Review',
        fields: [
          Card(
              child: ListTile(
                  title: Text('Karakoram Bistro'),
                  subtitle: Text('Ordered on Oct 24, 2023'))),
          SizedBox(height: 26),
          Center(
              child: Text('How was your experience?\n☆☆☆☆☆',
                  textAlign: TextAlign.center, style: TextStyle(fontSize: 28))),
          SizedBox(height: 20),
          TextField(
              maxLines: 6,
              decoration: InputDecoration(
                  labelText: 'Your Review',
                  hintText:
                      'Tell us what you loved about the food and service...')),
        ],
        button: 'Submit Review',
      );
}

class _FormPage extends StatelessWidget {
  const _FormPage(
      {required this.title, required this.fields, required this.button});
  final String title;
  final List<Widget> fields;
  final String button;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          leading: const GbBackButton(),
          title: Text(title),
        ),
        body: ResponsiveContent(
          maxWidth: 560,
          child: ListView(padding: const EdgeInsets.all(24), children: fields),
        ),
        bottomNavigationBar: Padding(
          padding: const EdgeInsets.all(24),
          child: GBButton(
            label: button,
            onPressed: () => navigateBack(context),
          ),
        ),
      );
}

class _ListPage extends StatelessWidget {
  const _ListPage({required this.title, required this.children});
  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(
          leading: const GbBackButton(),
          title: Text(title),
        ),
        body: ResponsiveContent(
            child: ListView(
                padding: const EdgeInsets.all(24), children: children)),
      );
}
