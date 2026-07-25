abstract interface class OrderRepository {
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
  });

  Stream<List<Map<String, dynamic>>> watchOrders();
}
