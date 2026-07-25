import 'package:gb_foodhub/features/home/data/catalog_cache_store.dart';
import 'package:gb_foodhub/features/home/data/catalog_repository.dart';
import 'package:gb_foodhub/services/connectivity_service.dart';
import 'package:gb_foodhub/shared/models/catalog.dart';

class CatalogOfflineException implements Exception {
  const CatalogOfflineException(this.message);
  final String message;

  @override
  String toString() => message;
}

class CachedCatalogRepository {
  CachedCatalogRepository({
    required CatalogRepository remote,
    required CatalogCacheStore cache,
    required ConnectivityService connectivity,
  })  : _remote = remote,
        _cache = cache,
        _connectivity = connectivity;

  final CatalogRepository _remote;
  final CatalogCacheStore _cache;
  final ConnectivityService _connectivity;

  CatalogSnapshot? _memorySnapshot;

  Future<DateTime?> get lastSyncAt async {
    _memorySnapshot ??= await _cache.load();
    return _memorySnapshot?.syncedAt ?? await _cache.getLastSyncAt();
  }

  Future<DateTime> syncAll() async {
    final categories = await _remote.fetchCategories();
    final restaurants = await _remote.fetchRestaurants();
    final foodItems = await _fetchAllFoodItems(restaurants);
    List<PromoBanner> banners = const [];
    try {
      banners = await _remote.fetchPromoBanners();
    } catch (_) {
      // Table may not exist until migration is applied; keep empty and use UI fallback.
    }
    final syncedAt = DateTime.now();
    final snapshot = CatalogSnapshot(
      syncedAt: syncedAt,
      categories: categories,
      restaurants: restaurants,
      foodItems: foodItems,
      banners: banners,
    );
    await _cache.save(snapshot);
    _memorySnapshot = snapshot;
    return syncedAt;
  }

  Future<List<FoodItem>> _fetchAllFoodItems(List<Restaurant> restaurants) async {
    final items = <FoodItem>[];
    for (final restaurant in restaurants) {
      items.addAll(await _remote.fetchFoodItems(restaurant.id));
    }
    return items;
  }

  Future<CatalogSnapshot> _requireSnapshot() async {
    _memorySnapshot ??= await _cache.load();
    final snapshot = _memorySnapshot;
    if (snapshot == null) {
      throw const CatalogOfflineException(
        'No saved catalog yet. Connect to the internet and sync once.',
      );
    }
    return snapshot;
  }

  Future<List<Category>> getCategories() async {
    return (await _requireSnapshot()).categories;
  }

  Future<List<PromoBanner>> getPromoBanners() async {
    return (await _requireSnapshot()).banners;
  }

  Future<List<Restaurant>> getRestaurants({String? categoryId}) async {
    final snapshot = await _requireSnapshot();
    if (categoryId == null) return snapshot.restaurants;

    final restaurantIds = snapshot.foodItems
        .where((item) => item.categoryId == categoryId)
        .map((item) => item.restaurantId)
        .toSet();

    return snapshot.restaurants.where((restaurant) => restaurantIds.contains(restaurant.id)).toList();
  }

  Future<List<Restaurant>> getFeaturedRestaurants() async {
    final snapshot = await _requireSnapshot();
    final featured = snapshot.restaurants.where((restaurant) => restaurant.isFeatured).toList();
    if (featured.isNotEmpty) return featured;
    return snapshot.restaurants;
  }

  Future<Restaurant?> getRestaurant(String id) async {
    final snapshot = await _requireSnapshot();
    for (final restaurant in snapshot.restaurants) {
      if (restaurant.id == id) return restaurant;
    }
    return null;
  }

  Future<List<FoodItem>> getFoodItems(String restaurantId) async {
    final snapshot = await _requireSnapshot();
    return snapshot.foodItems.where((item) => item.restaurantId == restaurantId).toList();
  }

  Future<FoodItem?> getFoodItem(String id) async {
    final snapshot = await _requireSnapshot();
    for (final item in snapshot.foodItems) {
      if (item.id == id) return item;
    }
    return null;
  }

  Future<List<FoodItem>> searchFoodItems(String query) async {
    final snapshot = await _requireSnapshot();
    final trimmed = query.trim().toLowerCase();
    if (trimmed.isEmpty) {
      return snapshot.foodItems.take(30).toList();
    }

    return snapshot.foodItems
        .where(
          (item) =>
              item.name.toLowerCase().contains(trimmed) ||
              item.description.toLowerCase().contains(trimmed),
        )
        .take(30)
        .toList();
  }

  Future<bool> get isOnline => _connectivity.checkOnline();
}
