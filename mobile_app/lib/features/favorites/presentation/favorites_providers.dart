import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:gb_foodhub/features/favorites/data/favorites_repository.dart';
import 'package:gb_foodhub/features/home/presentation/catalog_providers.dart';
import 'package:gb_foodhub/services/supabase_service.dart';
import 'package:gb_foodhub/shared/models/catalog.dart';

final favoritesRepositoryProvider = Provider<FavoritesRepository>((ref) {
  return FavoritesRepository(ref.watch(supabaseClientProvider));
});

class FavoriteRestaurantIdsNotifier extends AsyncNotifier<Set<String>> {
  @override
  Future<Set<String>> build() async {
    final session = ref.watch(authSessionProvider).valueOrNull;
    if (session == null) return {};
    return ref.read(favoritesRepositoryProvider).fetchRestaurantIds(session.user.id);
  }

  Future<bool> toggle(String restaurantId) async {
    final session = ref.read(authSessionProvider).valueOrNull;
    if (session == null) return false;

    final current = {...?state.valueOrNull};
    final isFavorite = current.contains(restaurantId);

    if (isFavorite) {
      current.remove(restaurantId);
    } else {
      current.add(restaurantId);
    }
    state = AsyncData(current);

    try {
      final repo = ref.read(favoritesRepositoryProvider);
      if (isFavorite) {
        await repo.removeRestaurant(session.user.id, restaurantId);
      } else {
        await repo.addRestaurant(session.user.id, restaurantId);
      }
      ref.invalidate(favoriteRestaurantsProvider);
      return true;
    } catch (_) {
      state = await AsyncValue.guard(() async {
        return ref.read(favoritesRepositoryProvider).fetchRestaurantIds(session.user.id);
      });
      rethrow;
    }
  }
}

final favoriteRestaurantIdsProvider =
    AsyncNotifierProvider<FavoriteRestaurantIdsNotifier, Set<String>>(FavoriteRestaurantIdsNotifier.new);

final favoriteRestaurantsProvider = FutureProvider<List<Restaurant>>((ref) async {
  final ids = await ref.watch(favoriteRestaurantIdsProvider.future);
  if (ids.isEmpty) return [];

  final repo = ref.watch(remoteCatalogRepositoryProvider);
  final restaurants = await Future.wait(ids.map(repo.fetchRestaurant));
  return restaurants.whereType<Restaurant>().toList();
});

Future<bool> toggleFavoriteRestaurant(WidgetRef ref, String restaurantId) async {
  return ref.read(favoriteRestaurantIdsProvider.notifier).toggle(restaurantId);
}
