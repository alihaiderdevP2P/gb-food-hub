import 'package:flutter/material.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/config/bootstrap.dart';
import 'package:gb_foodhub/core/routing/app_router.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await dotenv.load();
  await bootstrap();
  runApp(const ProviderScope(child: GBFoodHubApp()));
}

class GBFoodHubApp extends ConsumerWidget {
  const GBFoodHubApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);
    return MaterialApp.router(
      title: 'GB FoodHub',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      darkTheme: AppTheme.dark,
      routerConfig: router,
    );
  }
}

