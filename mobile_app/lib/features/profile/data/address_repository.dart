import 'package:gb_foodhub/shared/models/order.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class AddressRepository {
  const AddressRepository(this._client);

  final SupabaseClient _client;

  Future<List<UserAddress>> fetchAddresses() async {
    final user = _client.auth.currentUser;
    if (user == null) return [];
    final rows = await _client
        .from('addresses')
        .select()
        .eq('user_id', user.id)
        .order('is_default', ascending: false);
    return (rows as List).map((row) => UserAddress.fromJson(row as Map<String, dynamic>)).toList();
  }

  Future<UserAddress> createAddress({
    required String label,
    required String line1,
    required String city,
    String? phone,
    bool isDefault = true,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) throw StateError('Authentication required.');

    if (isDefault) {
      await _client.from('addresses').update({'is_default': false}).eq('user_id', user.id);
    }

    final row = await _client
        .from('addresses')
        .insert({
          'user_id': user.id,
          'label': label,
          'line1': line1,
          'city': city,
          'phone': phone,
          'is_default': isDefault,
        })
        .select()
        .single();
    return UserAddress.fromJson(row);
  }
}
