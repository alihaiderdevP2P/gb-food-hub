import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/core/layout/responsive_content.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/core/widgets/gb_button.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:go_router/go_router.dart';

class SplashPage extends StatelessWidget {
  const SplashPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
        body: InkWell(
          onTap: () => context.go('/onboarding'),
          child: const Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                CircleAvatar(
                    radius: 48,
                    backgroundColor: Colors.white,
                    child: Icon(Icons.restaurant,
                        color: AppColors.burnt, size: 48)),
                SizedBox(height: 24),
                Text('GB FoodHub',
                    style: TextStyle(
                        fontSize: 28,
                        fontWeight: FontWeight.w900,
                        color: AppColors.burnt)),
                SizedBox(height: 220),
                Text('Bringing the Taste of GB to Your Doorstep'),
              ],
            ),
          ),
        ),
      );
}

class OnboardingPage extends StatelessWidget {
  const OnboardingPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: ResponsiveContent(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                children: [
                  Align(
                      alignment: Alignment.centerRight,
                      child: TextButton(
                          onPressed: () => context.go('/login'),
                          child: const Text('Skip'))),
                  const Spacer(),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(34),
                    child: Image.network(
                      'https://images.unsplash.com/photo-1543352634-a1c51d9f1fa7?auto=format&fit=crop&w=900&q=80',
                      height: 420,
                      width: double.infinity,
                      fit: BoxFit.cover,
                    ),
                  ),
                  const SizedBox(height: 36),
                  const Text('Discover Local Flavors',
                      textAlign: TextAlign.center,
                      style:
                          TextStyle(fontSize: 30, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 14),
                  const Text(
                      'Explore the best restaurants and local delicacies from across the region.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 16)),
                  const Spacer(),
                  GBButton(
                      label: 'Next', onPressed: () => context.go('/login')),
                ],
              ),
            ),
          ),
        ),
      );
}

class LoginPage extends ConsumerStatefulWidget {
  const LoginPage({super.key});

  @override
  ConsumerState<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends ConsumerState<LoginPage> {
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _loading = false;
  bool _obscurePassword = true;

  @override
  void dispose() {
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() => _loading = true);
    try {
      await ref.read(authRepositoryProvider).signIn(
            email: _emailController.text.trim(),
            password: _passwordController.text,
          );
      ref.invalidate(currentProfileProvider);
      if (mounted) context.go('/');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _googleSignIn() async {
    setState(() => _loading = true);
    try {
      final redirect = kIsWeb ? Uri.base.origin : 'gbfoodhub://auth';
      await ref
          .read(authRepositoryProvider)
          .signInWithGoogle(redirectTo: redirect);
      ref.invalidate(currentProfileProvider);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => _AuthScaffold(
        title: 'Welcome Back',
        subtitle: 'Login to order your favorite local food',
        button: _loading ? 'Logging in...' : 'Login',
        onSubmit: _loading ? null : _submit,
        onGoogle: _loading ? null : _googleSignIn,
        footer: TextButton(
            onPressed: () => context.go('/register'),
            child: const Text("Don't have an account? Sign Up")),
        fields: [
          TextField(
            controller: _emailController,
            keyboardType: TextInputType.emailAddress,
            decoration: const InputDecoration(
                labelText: 'Email Address',
                prefixIcon: Icon(Icons.email_outlined),
                hintText: 'name@example.com'),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _passwordController,
            obscureText: _obscurePassword,
            decoration: InputDecoration(
              labelText: 'Password',
              prefixIcon: IconButton(
                tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                onPressed: () =>
                    setState(() => _obscurePassword = !_obscurePassword),
                icon: Icon(
                  _obscurePassword
                      ? Icons.lock_outline
                      : Icons.lock_open_outlined,
                ),
              ),
              suffixIcon: TextButton(
                  onPressed: () => context.go('/forgot-password'),
                  child: const Text('Forgot?')),
            ),
          ),
        ],
      );
}

class RegisterPage extends ConsumerStatefulWidget {
  const RegisterPage({super.key});

  @override
  ConsumerState<RegisterPage> createState() => _RegisterPageState();
}

class _RegisterPageState extends ConsumerState<RegisterPage> {
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _loading = false;
  bool _obscurePassword = true;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() => _loading = true);
    try {
      await ref.read(authRepositoryProvider).signUp(
            email: _emailController.text.trim(),
            password: _passwordController.text,
            fullName: _nameController.text.trim(),
            phone: _phoneController.text.trim(),
          );
      if (mounted) context.go('/');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _googleSignIn() async {
    setState(() => _loading = true);
    try {
      final redirect = kIsWeb ? Uri.base.origin : 'gbfoodhub://auth';
      await ref
          .read(authRepositoryProvider)
          .signInWithGoogle(redirectTo: redirect);
      ref.invalidate(currentProfileProvider);
      if (mounted) context.go('/');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => _AuthScaffold(
        title: 'Create Account',
        subtitle:
            'Join our community and taste the height of Gilgit-Baltistan freshness.',
        button: _loading ? 'Creating...' : 'Sign Up',
        onSubmit: _loading ? null : _submit,
        onGoogle: _loading ? null : _googleSignIn,
        footer: TextButton(
            onPressed: () => context.go('/login'),
            child: const Text('Already have an account? Login')),
        fields: [
          TextField(
            controller: _nameController,
            decoration: const InputDecoration(
                labelText: 'Full Name', prefixIcon: Icon(Icons.person_outline)),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _emailController,
            keyboardType: TextInputType.emailAddress,
            decoration: const InputDecoration(
                labelText: 'Email Address',
                prefixIcon: Icon(Icons.email_outlined)),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _phoneController,
            keyboardType: TextInputType.phone,
            decoration: const InputDecoration(
                labelText: 'Phone Number',
                prefixIcon: Icon(Icons.phone_outlined)),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _passwordController,
            obscureText: _obscurePassword,
            decoration: InputDecoration(
              labelText: 'Password',
              prefixIcon: IconButton(
                tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                onPressed: () =>
                    setState(() => _obscurePassword = !_obscurePassword),
                icon: Icon(
                  _obscurePassword
                      ? Icons.lock_outline
                      : Icons.lock_open_outlined,
                ),
              ),
            ),
          ),
        ],
      );
}

class ForgotPasswordPage extends ConsumerStatefulWidget {
  const ForgotPasswordPage({super.key});

  @override
  ConsumerState<ForgotPasswordPage> createState() => _ForgotPasswordPageState();
}

class _ForgotPasswordPageState extends ConsumerState<ForgotPasswordPage> {
  final _emailController = TextEditingController();
  bool _loading = false;

  @override
  void dispose() {
    _emailController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() => _loading = true);
    try {
      await ref
          .read(authRepositoryProvider)
          .sendPasswordReset(_emailController.text.trim());
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(content: Text('Reset link sent to your email.')));
        context.go('/login');
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => _AuthScaffold(
        title: 'Forgot Password',
        subtitle: 'Enter your email address to receive a reset link',
        button: _loading ? 'Sending...' : 'Send Reset Link',
        onSubmit: _loading ? null : _submit,
        footer: TextButton(
            onPressed: () => context.go('/login'),
            child: const Text('Back to Login')),
        fields: [
          TextField(
            controller: _emailController,
            keyboardType: TextInputType.emailAddress,
            decoration: const InputDecoration(
                labelText: 'Email Address',
                prefixIcon: Icon(Icons.email_outlined)),
          ),
        ],
      );
}

class OtpPage extends StatelessWidget {
  const OtpPage({super.key});

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('GB FoodHub')),
        body: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const Spacer(),
              const Text('Verify OTP',
                  style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900)),
              const Text(
                  "We've sent a 4-digit code to your phone\n+92 300 XXX XXXX",
                  textAlign: TextAlign.center),
              const SizedBox(height: 32),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: List.generate(
                  4,
                  (i) => const SizedBox(
                    width: 64,
                    child: TextField(
                      textAlign: TextAlign.center,
                      maxLength: 1,
                      decoration: InputDecoration(counterText: ''),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 32),
              GBButton(
                  label: 'Verify & Proceed', onPressed: () => context.go('/')),
              TextButton(
                  onPressed: () {},
                  child: const Text("Didn't receive the code? Resend")),
              const Spacer(),
            ],
          ),
        ),
      );
}

class _AuthScaffold extends StatelessWidget {
  const _AuthScaffold({
    required this.title,
    required this.subtitle,
    required this.button,
    required this.onSubmit,
    required this.fields,
    required this.footer,
    this.onGoogle,
  });

  final String title;
  final String subtitle;
  final String button;
  final VoidCallback? onSubmit;
  final VoidCallback? onGoogle;
  final List<Widget> fields;
  final Widget footer;

  @override
  Widget build(BuildContext context) => Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: EdgeInsets.all(responsivePadding(context) + 12),
              child: ResponsiveContent(
                maxWidth: 480,
                padding: EdgeInsets.zero,
                child: Column(
                  children: [
                    const CircleAvatar(
                        radius: 32,
                        backgroundColor: AppColors.orange,
                        child: Icon(Icons.restaurant, color: Colors.white)),
                    const SizedBox(height: 18),
                    const Text('GB FoodHub',
                        style: TextStyle(
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                            color: AppColors.burnt)),
                    const SizedBox(height: 34),
                    Card(
                      child: Padding(
                        padding: EdgeInsets.all(responsivePadding(context) + 14),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(title,
                                style: TextStyle(
                                    fontSize: MediaQuery.sizeOf(context).width < 400 ? 24 : 28,
                                    fontWeight: FontWeight.w900)),
                            Text(subtitle),
                            const SizedBox(height: 28),
                            ...fields,
                            const SizedBox(height: 26),
                            GBButton(label: button, onPressed: onSubmit),
                            if (onGoogle != null) ...[
                              const SizedBox(height: 16),
                              OutlinedButton.icon(
                                onPressed: onGoogle,
                                icon: const Icon(Icons.g_mobiledata, size: 28),
                                label: const Text('Continue with Google'),
                                style: OutlinedButton.styleFrom(
                                  minimumSize: const Size.fromHeight(52),
                                  shape: RoundedRectangleBorder(
                                      borderRadius: BorderRadius.circular(30)),
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    footer,
                  ],
                ),
              ),
            ),
          ),
        ),
      );
}
