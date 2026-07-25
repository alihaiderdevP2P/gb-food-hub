import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/profile/data/address_repository.dart';
import 'package:gb_foodhub/services/supabase_service.dart';
import 'package:gb_foodhub/shared/models/order.dart';

final addressRepositoryProvider = Provider<AddressRepository>((ref) {
  return AddressRepository(ref.watch(supabaseClientProvider));
});

final addressesProvider = FutureProvider<List<UserAddress>>((ref) {
  return ref.watch(addressRepositoryProvider).fetchAddresses();
});
