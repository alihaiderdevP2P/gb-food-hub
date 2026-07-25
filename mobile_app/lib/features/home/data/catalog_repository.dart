import 'package:gb_foodhub/shared/models/catalog.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class CatalogRepository {
  const CatalogRepository(this._client);

  final SupabaseClient _client;

  Future<List<Category>> fetchCategories() async {
    final rows = await _client
        .from('categories')
        .select()
        .eq('is_active', true)
        .order('sort_order');
    return (rows as List).map((row) => Category.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<List<PromoBanner>> fetchPromoBanners() async {
    final rows = await _client
        .from('promo_banners')
        .select()
        .eq('is_active', true)
        .order('sort_order');
    return (rows as List).map((row) => PromoBanner.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<List<Restaurant>> fetchRestaurants({String? categoryId}) async {
    if (categoryId == null) {
      final rows = await _client
          .from('restaurants')
          .select()
          .eq('is_approved', true)
          .eq('is_open', true)
          .order('rating', ascending: false);
      return (rows as List).map((row) => Restaurant.fromJson(row as Map<String, dynamic>)).toList();
    }

    final rows = await _client
        .from('food_items')
        .select('restaurant_id, restaurants(*)')
        .eq('is_available', true)
        .eq('category_id', categoryId);

    final seen = <String>{};
    final restaurants = <Restaurant>[];
    for (final row in rows as List) {
      final restaurant = row['restaurants'];
      if (restaurant is! Map<String, dynamic>) continue;
      if (restaurant['is_approved'] != true || restaurant['is_open'] != true) continue;
      final id = restaurant['id'] as String;
      if (seen.add(id)) {
        restaurants.add(Restaurant.fromJson(restaurant));
      }
    }
    restaurants.sort((a, b) => b.rating.compareTo(a.rating));
    return restaurants;
  }

  Future<List<Restaurant>> fetchFeaturedRestaurants() async {
    final rows = await _client
        .from('restaurants')
        .select()
        .eq('is_approved', true)
        .eq('is_open', true)
        .eq('is_featured', true)
        .order('rating', ascending: false);
    final featured = (rows as List).map((row) => Restaurant.fromJson(row as Map<String, dynamic>)).toList();
    if (featured.isNotEmpty) return featured;
    return fetchRestaurants();
  }

  Future<Restaurant?> fetchRestaurant(String id) async {
    final row = await _client.from('restaurants').select().eq('id', id).maybeSingle();
    if (row == null) return null;
    return Restaurant.fromJson(row);
  }

  Future<List<FoodItem>> fetchFoodItems(String restaurantId) async {
    final rows = await _client
        .from('food_items')
        .select('*, categories(name)')
        .eq('restaurant_id', restaurantId)
        .eq('is_available', true)
        .order('is_featured', ascending: false)
        .order('name');
    return (rows as List).map((row) => FoodItem.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<FoodItem?> fetchFoodItem(String id) async {
    final row = await _client
        .from('food_items')
        .select('*, categories(name)')
        .eq('id', id)
        .maybeSingle();
    if (row == null) return null;
    return FoodItem.fromJson(row);
  }

  Future<List<FoodItem>> searchFoodItems(String query) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      final rows = await _client
          .from('food_items')
          .select('*, categories(name)')
          .eq('is_available', true)
          .order('is_featured', ascending: false)
          .limit(30);
      return (rows as List).map((row) => FoodItem.fromJson(row as Map<String, dynamic>)).toList();
    }

    final rows = await _client
        .from('food_items')
        .select('*, categories(name)')
        .eq('is_available', true)
        .or('name.ilike.%$trimmed%,description.ilike.%$trimmed%')
        .limit(30);
    return (rows as List).map((row) => FoodItem.fromJson(row as Map<String, dynamic>)).toList();
  }
}
