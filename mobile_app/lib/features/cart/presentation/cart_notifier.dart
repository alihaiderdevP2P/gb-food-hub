import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/shared/models/catalog.dart';

class CartLine {
  const CartLine({required this.item, required this.quantity});

  final FoodItem item;
  final int quantity;

  int get lineTotal => item.price * quantity;
}

class CartState {
  const CartState({
    this.lines = const [],
    this.restaurantId,
    this.restaurantName,
    this.deliveryFee = 0,
  });

  final List<CartLine> lines;
  final String? restaurantId;
  final String? restaurantName;
  final int deliveryFee;

  int get itemCount => lines.fold(0, (sum, line) => sum + line.quantity);
  int get subtotal => lines.fold(0, (sum, line) => sum + line.lineTotal);
  int get taxAmount => (subtotal * 0.05).round();
  int get total => subtotal + deliveryFee + taxAmount;
  bool get isEmpty => lines.isEmpty;
}

class CartNotifier extends StateNotifier<CartState> {
  CartNotifier() : super(const CartState());

  bool addItem(FoodItem item, {String? restaurantName, int deliveryFee = 0}) {
    if (state.restaurantId != null && state.restaurantId != item.restaurantId) {
      return false;
    }

    final index = state.lines.indexWhere((line) => line.item.id == item.id);
    final nextLines = [...state.lines];
    if (index >= 0) {
      nextLines[index] = CartLine(item: item, quantity: nextLines[index].quantity + 1);
    } else {
      nextLines.add(CartLine(item: item, quantity: 1));
    }

    state = CartState(
      lines: nextLines,
      restaurantId: item.restaurantId,
      restaurantName: restaurantName ?? state.restaurantName,
      deliveryFee: deliveryFee > 0 ? deliveryFee : state.deliveryFee,
    );
    return true;
  }

  void replaceRestaurant({
    required FoodItem item,
    required String restaurantName,
    int deliveryFee = 0,
  }) {
    state = CartState(
      lines: [CartLine(item: item, quantity: 1)],
      restaurantId: item.restaurantId,
      restaurantName: restaurantName,
      deliveryFee: deliveryFee,
    );
  }

  void increment(String foodItemId) {
    state = CartState(
      lines: state.lines
          .map((line) => line.item.id == foodItemId ? CartLine(item: line.item, quantity: line.quantity + 1) : line)
          .toList(),
      restaurantId: state.restaurantId,
      restaurantName: state.restaurantName,
      deliveryFee: state.deliveryFee,
    );
  }

  void decrement(String foodItemId) {
    final nextLines = <CartLine>[];
    for (final line in state.lines) {
      if (line.item.id != foodItemId) {
        nextLines.add(line);
        continue;
      }
      if (line.quantity > 1) {
        nextLines.add(CartLine(item: line.item, quantity: line.quantity - 1));
      }
    }
    if (nextLines.isEmpty) {
      clear();
      return;
    }
    state = CartState(
      lines: nextLines,
      restaurantId: state.restaurantId,
      restaurantName: state.restaurantName,
      deliveryFee: state.deliveryFee,
    );
  }

  void remove(String foodItemId) {
    final nextLines = state.lines.where((line) => line.item.id != foodItemId).toList();
    if (nextLines.isEmpty) {
      clear();
      return;
    }
    state = CartState(
      lines: nextLines,
      restaurantId: state.restaurantId,
      restaurantName: state.restaurantName,
      deliveryFee: state.deliveryFee,
    );
  }

  void clear() => state = const CartState();
}
