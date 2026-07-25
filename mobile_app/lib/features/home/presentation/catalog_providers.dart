import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/home/data/cached_catalog_repository.dart';
import 'package:gb_foodhub/features/home/data/catalog_cache_store.dart';
import 'package:gb_foodhub/features/home/data/catalog_repository.dart';
import 'package:gb_foodhub/services/connectivity_service.dart';
import 'package:gb_foodhub/services/supabase_service.dart';
import 'package:gb_foodhub/shared/models/catalog.dart';

final connectivityServiceProvider = Provider<ConnectivityService>((ref) {
  return ConnectivityService();
});

final isOnlineProvider = StreamProvider<bool>((ref) {
  return ref.watch(connectivityServiceProvider).onStatusChanged;
});

final catalogCacheStoreProvider = Provider<CatalogCacheStore>((ref) {
  return CatalogCacheStore();
});

final remoteCatalogRepositoryProvider = Provider<CatalogRepository>((ref) {
  return CatalogRepository(ref.watch(supabaseClientProvider));
});

final cachedCatalogRepositoryProvider = Provider<CachedCatalogRepository>((ref) {
  return CachedCatalogRepository(
    remote: ref.watch(remoteCatalogRepositoryProvider),
    cache: ref.watch(catalogCacheStoreProvider),
    connectivity: ref.watch(connectivityServiceProvider),
  );
});

class CatalogSyncNotifier extends AsyncNotifier<DateTime?> {
  @override
  Future<DateTime?> build() {
    ref.listen(isOnlineProvider, (previous, next) {
      final wasOffline = previous?.valueOrNull == false;
      final isOnline = next.valueOrNull ?? false;
      if (wasOffline && isOnline) {
        refresh();
      }
    });
    return _syncCatalog();
  }

  Future<void> refresh() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(_syncCatalog);
    _invalidateCatalogProviders();
  }

  Future<DateTime?> _syncCatalog() async {
    final repo = ref.read(cachedCatalogRepositoryProvider);
    if (await repo.isOnline) {
      try {
        return await repo.syncAll();
      } catch (_) {
        return repo.lastSyncAt;
      }
    }
    return repo.lastSyncAt;
  }

  void _invalidateCatalogProviders() {
    ref.invalidate(categoriesProvider);
    ref.invalidate(promoBannersProvider);
    ref.invalidate(featuredRestaurantsProvider);
    ref.invalidate(restaurantsProvider);
    ref.invalidate(restaurantProvider);
    ref.invalidate(restaurantMenuProvider);
    ref.invalidate(foodSearchProvider);
    ref.invalidate(foodItemProvider);
  }
}

final catalogSyncProvider = AsyncNotifierProvider<CatalogSyncNotifier, DateTime?>(CatalogSyncNotifier.new);

void invalidateCatalogData(WidgetRef ref) {
  ref.read(catalogSyncProvider.notifier).refresh();
}

final categoriesProvider = FutureProvider<List<Category>>((ref) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getCategories();
});

final promoBannersProvider = FutureProvider<List<PromoBanner>>((ref) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getPromoBanners();
});

final featuredRestaurantsProvider = FutureProvider<List<Restaurant>>((ref) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getFeaturedRestaurants();
});

final restaurantsProvider = FutureProvider.family<List<Restaurant>, String?>((ref, categoryId) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getRestaurants(categoryId: categoryId);
});

final restaurantProvider = FutureProvider.family<Restaurant?, String>((ref, id) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getRestaurant(id);
});

final restaurantMenuProvider = FutureProvider.family<List<FoodItem>, String>((ref, restaurantId) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getFoodItems(restaurantId);
});

final foodSearchProvider = FutureProvider.family<List<FoodItem>, String>((ref, query) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).searchFoodItems(query);
});

final foodItemProvider = FutureProvider.family<FoodItem?, String>((ref, id) async {
  await ref.watch(catalogSyncProvider.future);
  return ref.watch(cachedCatalogRepositoryProvider).getFoodItem(id);
});

final selectedCategoryIdProvider = StateProvider<String?>((ref) => null);
