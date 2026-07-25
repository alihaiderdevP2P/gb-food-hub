import 'dart:convert';

import 'package:gb_foodhub/shared/models/catalog.dart';
import 'package:shared_preferences/shared_preferences.dart';

class CatalogSnapshot {
  const CatalogSnapshot({
    required this.syncedAt,
    required this.categories,
    required this.restaurants,
    required this.foodItems,
    this.banners = const [],
  });

  final DateTime syncedAt;
  final List<Category> categories;
  final List<Restaurant> restaurants;
  final List<FoodItem> foodItems;
  final List<PromoBanner> banners;

  Map<String, dynamic> toJson() => {
        'synced_at': syncedAt.toIso8601String(),
        'categories': categories.map((item) => item.toJson()).toList(),
        'restaurants': restaurants.map((item) => item.toJson()).toList(),
        'food_items': foodItems.map((item) => item.toJson()).toList(),
        'banners': banners.map((item) => item.toJson()).toList(),
      };

  factory CatalogSnapshot.fromJson(Map<String, dynamic> json) {
    return CatalogSnapshot(
      syncedAt: DateTime.parse(json['synced_at'] as String),
      categories: (json['categories'] as List)
          .map((row) => Category.fromJson(row as Map<String, dynamic>))
          .toList(),
      restaurants: (json['restaurants'] as List)
          .map((row) => Restaurant.fromJson(row as Map<String, dynamic>))
          .toList(),
      foodItems: (json['food_items'] as List)
          .map((row) => FoodItem.fromJson(row as Map<String, dynamic>))
          .toList(),
      banners: (json['banners'] as List? ?? const [])
          .map((row) => PromoBanner.fromJson(row as Map<String, dynamic>))
          .toList(),
    );
  }
}

class CatalogCacheStore {
  static const _snapshotKey = 'catalog_snapshot_v2';

  Future<CatalogSnapshot?> load() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_snapshotKey);
    if (raw == null || raw.isEmpty) return null;
    try {
      return CatalogSnapshot.fromJson(jsonDecode(raw) as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }

  Future<DateTime?> getLastSyncAt() async {
    final snapshot = await load();
    return snapshot?.syncedAt;
  }

  Future<void> save(CatalogSnapshot snapshot) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_snapshotKey, jsonEncode(snapshot.toJson()));
  }

  Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_snapshotKey);
  }
}
