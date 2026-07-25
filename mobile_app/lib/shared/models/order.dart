class OrderSummary {
  factory OrderSummary.fromJson(Map<String, dynamic> json) {
    final items = (json['order_items'] as List?) ?? const [];
    final itemText = items.map((item) {
      final row = item as Map<String, dynamic>;
      return '${row['name_snapshot']} (${row['quantity']}x)';
    }).join(', ');

    final restaurant = json['restaurants'];
    return OrderSummary(
      id: json['id'] as String,
      orderNumber: json['order_number'] as String,
      status: json['status'] as String,
      totalAmount: json['total_amount'] as int? ?? 0,
      placedAt: DateTime.parse(json['placed_at'] as String),
      restaurantName: restaurant is Map
          ? restaurant['name'] as String? ?? 'Restaurant'
          : 'Restaurant',
      itemsSummary: itemText.isEmpty ? 'Order items' : itemText,
    );
  }
  const OrderSummary({
    required this.id,
    required this.orderNumber,
    required this.status,
    required this.totalAmount,
    required this.placedAt,
    required this.restaurantName,
    required this.itemsSummary,
  });

  final String id;
  final String orderNumber;
  final String status;
  final int totalAmount;
  final DateTime placedAt;
  final String restaurantName;
  final String itemsSummary;
}

class UserAddress {
  factory UserAddress.fromJson(Map<String, dynamic> json) => UserAddress(
        id: json['id'] as String,
        label: json['label'] as String,
        line1: json['line1'] as String,
        city: json['city'] as String,
        phone: json['phone'] as String?,
        isDefault: json['is_default'] as bool? ?? false,
      );
  const UserAddress({
    required this.id,
    required this.label,
    required this.line1,
    required this.city,
    this.phone,
    this.isDefault = false,
  });

  final String id;
  final String label;
  final String line1;
  final String city;
  final String? phone;
  final bool isDefault;
}
