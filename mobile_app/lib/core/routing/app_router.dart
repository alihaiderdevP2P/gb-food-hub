import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_pages.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:gb_foodhub/features/home/presentation/home_page.dart';
import 'package:gb_foodhub/features/orders/presentation/order_pages.dart';
import 'package:gb_foodhub/features/profile/presentation/profile_pages.dart';
import 'package:go_router/go_router.dart';

const _authRoutes = {
  '/splash',
  '/onboarding',
  '/login',
  '/register',
  '/forgot-password',
  '/otp',
};

final routerProvider = Provider<GoRouter>((ref) {
  final authState = ref.watch(authSessionProvider);

  return GoRouter(
    initialLocation: '/splash',
    redirect: (context, state) {
      final session = authState.valueOrNull;
      final location = state.matchedLocation;
      final isAuthRoute = _authRoutes.contains(location);

      if (session != null && isAuthRoute && location != '/splash') {
        return '/';
      }

      return null;
    },
    routes: [
      GoRoute(path: '/splash', builder: (_, __) => const SplashPage()),
      GoRoute(path: '/onboarding', builder: (_, __) => const OnboardingPage()),
      GoRoute(path: '/login', builder: (_, __) => const LoginPage()),
      GoRoute(path: '/register', builder: (_, __) => const RegisterPage()),
      GoRoute(
          path: '/forgot-password',
          builder: (_, __) => const ForgotPasswordPage()),
      GoRoute(path: '/otp', builder: (_, __) => const OtpPage()),
      GoRoute(path: '/', builder: (_, __) => const HomePage()),
      GoRoute(path: '/search', builder: (_, __) => const SearchPage()),
      GoRoute(
          path: '/restaurants',
          builder: (_, __) => const RestaurantListingPage()),
      GoRoute(
          path: '/restaurant/:id',
          builder: (_, state) =>
              RestaurantDetailsPage(id: state.pathParameters['id']!)),
      GoRoute(
          path: '/food/:id',
          builder: (_, state) =>
              FoodDetailsPage(id: state.pathParameters['id']!)),
      GoRoute(path: '/cart', builder: (_, __) => const CartPage()),
      GoRoute(path: '/checkout', builder: (_, __) => const CheckoutPage()),
      GoRoute(path: '/orders', builder: (_, __) => const OrderHistoryPage()),
      GoRoute(
          path: '/tracking/:id',
          builder: (_, state) => OrderTrackingPage(
                id: state.pathParameters['id']!,
                fromSuccess: state.uri.queryParameters['from'] == 'success',
              )),
      GoRoute(path: '/success', builder: (_, __) => const PaymentSuccessPage()),
      GoRoute(path: '/favorites', builder: (_, __) => const FavoritesPage()),
      GoRoute(
          path: '/notifications',
          builder: (_, __) => const NotificationsPage()),
      GoRoute(path: '/profile', builder: (_, __) => const ProfilePage()),
      GoRoute(
          path: '/edit-profile', builder: (_, __) => const EditProfilePage()),
      GoRoute(
          path: '/change-password',
          builder: (_, __) => const ChangePasswordPage()),
      GoRoute(path: '/addresses', builder: (_, __) => const AddressPage()),
      GoRoute(path: '/settings', builder: (_, __) => const SettingsPage()),
      GoRoute(path: '/reviews', builder: (_, __) => const ReviewsPage()),
      GoRoute(
          path: '/write-review', builder: (_, __) => const WriteReviewPage()),
    ],
  );
});
