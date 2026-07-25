import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/features/cart/presentation/cart_providers.dart';
import 'package:gb_foodhub/shared/models/catalog.dart';

Future<void> addFoodToCart(
  BuildContext context,
  WidgetRef ref, {
  required FoodItem item,
  String? restaurantName,
  int deliveryFee = 150,
}) async {
  final cart = ref.read(cartProvider.notifier);
  final added = cart.addItem(item,
      restaurantName: restaurantName, deliveryFee: deliveryFee);
  if (added) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${item.name} added to cart')),
      );
    }
    return;
  }

  final replace = await showDialog<bool>(
    context: context,
    builder: (ctx) => AlertDialog(
      title: const Text('Replace cart?'),
      content: const Text(
          'Your cart has items from another restaurant. Clear it and add this item?'),
      actions: [
        TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Cancel')),
        FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Replace')),
      ],
    ),
  );

  if (replace ?? false) {
    cart.replaceRestaurant(
        item: item,
        restaurantName: restaurantName ?? 'Restaurant',
        deliveryFee: deliveryFee);
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('${item.name} added to cart')),
      );
    }
  }
}
