import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/cart/presentation/cart_notifier.dart';

final cartProvider = StateNotifierProvider<CartNotifier, CartState>((ref) {
  return CartNotifier();
});
