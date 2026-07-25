import 'package:gb_foodhub/features/orders/domain/order_repository.dart';
import 'package:gb_foodhub/shared/models/order.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseOrderRepository implements OrderRepository {
  const SupabaseOrderRepository(this._client);
  final SupabaseClient _client;

  static const _allowedMethods = {
    'cod',
    'jazzcash',
    'easypaisa',
  };

  @override
  Future<String> placeOrder({
    required String restaurantId,
    required String addressId,
    required List<Map<String, dynamic>> items,
    required int subtotal,
    required int deliveryFee,
    required int taxAmount,
    required String paymentMethod,
    String? walletAccount,
    String? transactionId,
  }) async {
    final user = _client.auth.currentUser;
    if (user == null) throw StateError('Authentication required.');

    final method = paymentMethod.toLowerCase();
    if (!_allowedMethods.contains(method)) {
      throw ArgumentError('Unsupported payment method: $paymentMethod');
    }

    if (method != 'cod') {
      final account = walletAccount?.trim() ?? '';
      if (account.length < 11) {
        throw ArgumentError('Enter a valid JazzCash / EasyPaisa mobile number.');
      }
    }

    final total = subtotal + deliveryFee + taxAmount;
    final orderNumber = 'GB-${DateTime.now().millisecondsSinceEpoch}';

    final order = await _client
        .from('orders')
        .insert({
          'user_id': user.id,
          'restaurant_id': restaurantId,
          'address_id': addressId,
          'order_number': orderNumber,
          'subtotal': subtotal,
          'delivery_fee': deliveryFee,
          'tax_amount': taxAmount,
          'total_amount': total,
          'status': 'pending',
        })
        .select('id, order_number')
        .single();

    final orderId = order['id'] as String;
    await _client
        .from('order_items')
        .insert(items.map((item) => {...item, 'order_id': orderId}).toList());

    final tid = transactionId?.trim();
    await _client.from('payments').insert({
      'order_id': orderId,
      'method': method,
      'status': 'pending',
      'amount': total,
      if (tid != null && tid.isNotEmpty) 'provider_reference': tid,
      'metadata': {
        if (walletAccount != null && walletAccount.trim().isNotEmpty)
          'wallet_account': walletAccount.trim(),
        if (tid != null && tid.isNotEmpty) 'transaction_id': tid,
        'channel': 'mobile_checkout',
      },
    });

    return orderId;
  }

  /// Kept for older call sites / tests.
  Future<String> placeCashOnDeliveryOrder({
    required String restaurantId,
    required String addressId,
    required List<Map<String, dynamic>> items,
    required int subtotal,
    required int deliveryFee,
    required int taxAmount,
  }) {
    return placeOrder(
      restaurantId: restaurantId,
      addressId: addressId,
      items: items,
      subtotal: subtotal,
      deliveryFee: deliveryFee,
      taxAmount: taxAmount,
      paymentMethod: 'cod',
    );
  }

  Future<OrderSummary?> fetchOrder(String id) async {
    final row = await _client
        .from('orders')
        .select(
            '*, restaurants(name), order_items(name_snapshot, quantity, unit_price)')
        .eq('id', id)
        .maybeSingle();
    if (row == null) return null;
    return OrderSummary.fromJson(row);
  }

  Future<List<OrderSummary>> fetchOrders() async {
    final user = _client.auth.currentUser;
    if (user == null) return [];
    final rows = await _client
        .from('orders')
        .select(
            '*, restaurants(name), order_items(name_snapshot, quantity, unit_price)')
        .eq('user_id', user.id)
        .order('placed_at', ascending: false);
    return (rows as List)
        .map((row) => OrderSummary.fromJson(row as Map<String, dynamic>))
        .toList();
  }

  @override
  Stream<List<Map<String, dynamic>>> watchOrders() {
    final user = _client.auth.currentUser;
    if (user == null) return const Stream.empty();
    return _client
        .from('orders')
        .stream(primaryKey: ['id'])
        .eq('user_id', user.id)
        .order('placed_at')
        .map((rows) => rows);
  }
}
