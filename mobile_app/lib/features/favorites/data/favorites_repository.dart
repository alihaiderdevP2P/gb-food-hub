import 'package:supabase_flutter/supabase_flutter.dart';

class FavoritesRepository {
  const FavoritesRepository(this._client);

  final SupabaseClient _client;

  Future<Set<String>> fetchRestaurantIds(String userId) async {
    final rows = await _client
        .from('favorites')
        .select('restaurant_id')
        .eq('user_id', userId)
        .not('restaurant_id', 'is', null);

    return (rows as List)
        .map((row) => row['restaurant_id'] as String?)
        .whereType<String>()
        .toSet();
  }

  Future<void> addRestaurant(String userId, String restaurantId) async {
    await _client.from('favorites').upsert(
      {
        'user_id': userId,
        'restaurant_id': restaurantId,
      },
      onConflict: 'user_id,restaurant_id',
    );
  }

  Future<void> removeRestaurant(String userId, String restaurantId) async {
    await _client
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('restaurant_id', restaurantId);
  }
}
