import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/orders/data/supabase_order_repository.dart';
import 'package:gb_foodhub/features/orders/domain/order_repository.dart';
import 'package:gb_foodhub/services/supabase_service.dart';
import 'package:gb_foodhub/shared/models/order.dart';

final orderRepositoryProvider = Provider<OrderRepository>((ref) {
  return SupabaseOrderRepository(ref.watch(supabaseClientProvider));
});

final ordersListProvider = FutureProvider<List<OrderSummary>>((ref) async {
  final repo = ref.watch(orderRepositoryProvider) as SupabaseOrderRepository;
  return repo.fetchOrders();
});

final orderDetailProvider = FutureProvider.family<OrderSummary?, String>((ref, id) async {
  final repo = ref.watch(orderRepositoryProvider) as SupabaseOrderRepository;
  return repo.fetchOrder(id);
});

final lastPlacedOrderIdProvider = StateProvider<String?>((ref) => null);
