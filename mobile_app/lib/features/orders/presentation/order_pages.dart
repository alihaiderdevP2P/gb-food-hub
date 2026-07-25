import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/core/layout/responsive_content.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/core/widgets/gb_back_button.dart';
import 'package:gb_foodhub/core/widgets/gb_button.dart';
import 'package:gb_foodhub/core/widgets/shell_scaffold.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:gb_foodhub/features/cart/presentation/cart_providers.dart';
import 'package:gb_foodhub/features/orders/presentation/order_providers.dart';
import 'package:gb_foodhub/features/profile/presentation/address_providers.dart';
import 'package:gb_foodhub/shared/models/order.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';

class CartPage extends ConsumerWidget {
  const CartPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final cart = ref.watch(cartProvider);
    final formatter = NumberFormat.currency(
        locale: 'en_PK', symbol: 'PKR ', decimalDigits: 0);

    return Scaffold(
      appBar: AppBar(
        leading: const GbBackButton(),
        title: const Text('Your Cart'),
        actions: [
          if (!cart.isEmpty)
            IconButton(
              onPressed: () => ref.read(cartProvider.notifier).clear(),
              icon: const Icon(Icons.delete_outline),
            ),
        ],
      ),
      body: ResponsiveContent(
        padding: EdgeInsets.all(responsivePadding(context)),
        child: cart.isEmpty
            ? const Center(
                child: Text(
                    'Your cart is empty.\nBrowse restaurants to order pizza, drinks & more.',
                    textAlign: TextAlign.center))
            : ListView(
                padding: EdgeInsets.zero,
                children: [
                  if (cart.restaurantName != null)
                    Text(cart.restaurantName!,
                        style: const TextStyle(
                            fontWeight: FontWeight.w800, fontSize: 18)),
                  const SizedBox(height: 12),
                  for (final line in cart.lines)
                    Card(
                      child: ListTile(
                        contentPadding: const EdgeInsets.all(14),
                        leading: ClipRRect(
                          borderRadius: BorderRadius.circular(8),
                          child: CachedNetworkImage(
                              imageUrl: line.item.imageUrl,
                              width: 72,
                              height: 72,
                              fit: BoxFit.cover),
                        ),
                        title: Text(line.item.name,
                            style:
                                const TextStyle(fontWeight: FontWeight.w800)),
                        subtitle: Text(
                            '${line.item.categoryName ?? 'Food'} • ${formatter.format(line.item.price)}'),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            IconButton(
                                onPressed: () => ref
                                    .read(cartProvider.notifier)
                                    .decrement(line.item.id),
                                icon: const Icon(Icons.remove_circle_outline)),
                            Text('${line.quantity}',
                                style: const TextStyle(
                                    fontWeight: FontWeight.w800)),
                            IconButton(
                                onPressed: () => ref
                                    .read(cartProvider.notifier)
                                    .increment(line.item.id),
                                icon: const Icon(Icons.add_circle_outline)),
                          ],
                        ),
                      ),
                    ),
                  const SizedBox(height: 22),
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Bill Summary',
                              style: TextStyle(
                                  fontSize: 22, fontWeight: FontWeight.w900)),
                          const SizedBox(height: 18),
                          _BillRow('Subtotal', formatter.format(cart.subtotal)),
                          _BillRow('Delivery Fee',
                              formatter.format(cart.deliveryFee)),
                          _BillRow(
                              'Taxes (5%)', formatter.format(cart.taxAmount)),
                          const Divider(height: 26),
                          _BillRow('Total Pay', formatter.format(cart.total),
                              strong: true),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
      ),
      bottomNavigationBar: cart.isEmpty
          ? null
          : Padding(
              padding: const EdgeInsets.all(24),
              child: GBButton(
                label: 'Proceed to Checkout',
                onPressed: () {
                  if (!ref.read(isSignedInProvider)) {
                    context.go('/login');
                    return;
                  }
                  context.push('/checkout');
                },
              ),
            ),
    );
  }
}

class CheckoutPage extends ConsumerStatefulWidget {
  const CheckoutPage({super.key});

  @override
  ConsumerState<CheckoutPage> createState() => _CheckoutPageState();
}

class _CheckoutPageState extends ConsumerState<CheckoutPage> {
  final _labelController = TextEditingController(text: 'Home');
  final _line1Controller = TextEditingController(text: 'Main Airport Road');
  final _cityController = TextEditingController(text: 'Gilgit');
  final _phoneController = TextEditingController();
  final _walletController = TextEditingController();
  final _txnController = TextEditingController();
  String _paymentMethod = 'cod';
  bool _placing = false;

  @override
  void dispose() {
    _labelController.dispose();
    _line1Controller.dispose();
    _cityController.dispose();
    _phoneController.dispose();
    _walletController.dispose();
    _txnController.dispose();
    super.dispose();
  }

  Future<void> _placeOrder() async {
    final cart = ref.read(cartProvider);
    if (cart.isEmpty || cart.restaurantId == null) return;

    if (_paymentMethod != 'cod') {
      final wallet = _walletController.text.trim();
      if (wallet.length < 11) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Enter your JazzCash / EasyPaisa mobile number (11 digits).'),
          ),
        );
        return;
      }
    }

    setState(() => _placing = true);
    try {
      final addressRepo = ref.read(addressRepositoryProvider);
      final addresses = await addressRepo.fetchAddresses();
      UserAddress address;
      if (addresses.isEmpty) {
        address = await addressRepo.createAddress(
          label: _labelController.text.trim(),
          line1: _line1Controller.text.trim(),
          city: _cityController.text.trim(),
          phone: _phoneController.text.trim().isEmpty
              ? null
              : _phoneController.text.trim(),
        );
      } else {
        address = addresses.firstWhere((a) => a.isDefault,
            orElse: () => addresses.first);
      }

      final orderRepo = ref.read(orderRepositoryProvider);
      final items = cart.lines
          .map(
            (line) => {
              'food_item_id': line.item.id,
              'name_snapshot': line.item.name,
              'unit_price': line.item.price,
              'quantity': line.quantity,
            },
          )
          .toList();

      final orderId = await orderRepo.placeOrder(
        restaurantId: cart.restaurantId!,
        addressId: address.id,
        items: items,
        subtotal: cart.subtotal,
        deliveryFee: cart.deliveryFee,
        taxAmount: cart.taxAmount,
        paymentMethod: _paymentMethod,
        walletAccount:
            _paymentMethod == 'cod' ? null : _walletController.text.trim(),
        transactionId: _txnController.text.trim().isEmpty
            ? null
            : _txnController.text.trim(),
      );

      ref.read(lastPlacedOrderIdProvider.notifier).state = orderId;
      ref.read(cartProvider.notifier).clear();
      ref.invalidate(ordersListProvider);
      if (mounted) context.go('/success');
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _placing = false);
    }
  }

  Widget _paymentTile({
    required String value,
    required String title,
    required String subtitle,
    required IconData icon,
  }) {
    final selected = _paymentMethod == value;
    return Card(
      color: selected ? AppColors.burnt.withValues(alpha: 0.08) : null,
      child: ListTile(
        onTap: () => setState(() => _paymentMethod = value),
        leading: Icon(icon, color: selected ? AppColors.burnt : null),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
        subtitle: Text(subtitle),
        trailing: Icon(
          selected ? Icons.check_circle : Icons.circle_outlined,
          color: selected ? AppColors.burnt : Colors.grey,
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final cart = ref.watch(cartProvider);
    final addresses = ref.watch(addressesProvider);
    final formatter = NumberFormat.currency(
        locale: 'en_PK', symbol: 'PKR ', decimalDigits: 0);
    final profile = ref.watch(currentProfileProvider).valueOrNull;
    final jazzMerchant =
        dotenv.env['JAZZCASH_MERCHANT_NUMBER'] ?? '03001234567';
    final easyMerchant =
        dotenv.env['EASYPAISA_MERCHANT_NUMBER'] ?? '03009876543';

    if (_phoneController.text.isEmpty && profile?.phone != null) {
      _phoneController.text = profile!.phone!;
    }
    if (_walletController.text.isEmpty && profile?.phone != null) {
      _walletController.text = profile!.phone!;
    }

    final isWallet = _paymentMethod == 'jazzcash' || _paymentMethod == 'easypaisa';
    final merchantNumber =
        _paymentMethod == 'jazzcash' ? jazzMerchant : easyMerchant;
    final walletLabel =
        _paymentMethod == 'jazzcash' ? 'JazzCash' : 'EasyPaisa';

    return Scaffold(
      appBar: AppBar(
        leading: const GbBackButton(),
        title: const Text('Checkout'),
      ),
      body: ResponsiveContent(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            const Text('Delivery Address',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
            const SizedBox(height: 12),
            addresses.when(
              loading: () => const CircularProgressIndicator(),
              error: (_, __) => const Text('Could not load saved addresses.'),
              data: (saved) {
                if (saved.isNotEmpty) {
                  final address = saved.firstWhere((a) => a.isDefault,
                      orElse: () => saved.first);
                  return Card(
                    child: ListTile(
                      leading: const Icon(Icons.location_on_outlined),
                      title: Text(address.label),
                      subtitle: Text('${address.line1}, ${address.city}'),
                    ),
                  );
                }
                return Column(
                  children: [
                    TextField(
                        controller: _labelController,
                        decoration: const InputDecoration(
                            labelText: 'Label (Home/Office)')),
                    const SizedBox(height: 12),
                    TextField(
                        controller: _line1Controller,
                        decoration:
                            const InputDecoration(labelText: 'Street Address')),
                    const SizedBox(height: 12),
                    TextField(
                        controller: _cityController,
                        decoration: const InputDecoration(labelText: 'City')),
                    const SizedBox(height: 12),
                    TextField(
                        controller: _phoneController,
                        decoration: const InputDecoration(labelText: 'Phone')),
                  ],
                );
              },
            ),
            const SizedBox(height: 24),
            const Text('Payment Method',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
            const SizedBox(height: 8),
            _paymentTile(
              value: 'cod',
              title: 'Cash on Delivery',
              subtitle: 'Pay cash when your order arrives',
              icon: Icons.payments_outlined,
            ),
            _paymentTile(
              value: 'jazzcash',
              title: 'JazzCash',
              subtitle: 'Send payment via JazzCash mobile account',
              icon: Icons.phone_android,
            ),
            _paymentTile(
              value: 'easypaisa',
              title: 'EasyPaisa',
              subtitle: 'Send payment via EasyPaisa mobile account',
              icon: Icons.account_balance_wallet_outlined,
            ),
            if (isWallet) ...[
              const SizedBox(height: 12),
              Card(
                color: AppColors.sand,
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Send PKR ${formatter.format(cart.total).replaceAll('PKR ', '')} to $walletLabel',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                      const SizedBox(height: 6),
                      SelectableText(
                        'Merchant: $merchantNumber',
                        style: const TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w900,
                          color: AppColors.burnt,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '1. Open $walletLabel app\n'
                        '2. Send money to the merchant number\n'
                        '3. Enter your wallet number + TID below',
                        style: TextStyle(color: Colors.grey.shade700, height: 1.4),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _walletController,
                keyboardType: TextInputType.phone,
                decoration: InputDecoration(
                  labelText: 'Your $walletLabel number',
                  hintText: '03XXXXXXXXX',
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _txnController,
                decoration: const InputDecoration(
                  labelText: 'Transaction ID / TID (optional)',
                  hintText: 'From payment SMS',
                ),
              ),
            ],
            const SizedBox(height: 24),
            const Text('Order Summary',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Column(
                  children: [
                    for (final line in cart.lines)
                      _BillRow('${line.item.name} x${line.quantity}',
                          formatter.format(line.lineTotal)),
                    const Divider(),
                    _BillRow('Subtotal', formatter.format(cart.subtotal)),
                    _BillRow('Delivery', formatter.format(cart.deliveryFee)),
                    _BillRow('Tax', formatter.format(cart.taxAmount)),
                    const Divider(),
                    _BillRow('Total', formatter.format(cart.total),
                        strong: true),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: Padding(
        padding: const EdgeInsets.all(24),
        child: GBButton(
          label: _placing
              ? 'Placing Order...'
              : isWallet
                  ? 'Confirm $walletLabel Payment'
                  : 'Place Order (COD)',
          onPressed: _placing ? null : _placeOrder,
        ),
      ),
    );
  }
}

class OrderHistoryPage extends ConsumerWidget {
  const OrderHistoryPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final orders = ref.watch(ordersListProvider);
    final formatter = NumberFormat.currency(
        locale: 'en_PK', symbol: 'PKR ', decimalDigits: 0);
    final dateFormat = DateFormat('MMM d, yyyy • hh:mm a');

    return ShellScaffold(
      index: 2,
      onTap: (i) {
        final paths = ['/', '/search', '/orders', '/favorites', '/profile'];
        context.go(paths[i]);
      },
      child: ResponsiveContent(
        child: orders.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => Center(child: Text(e.toString())),
          data: (items) => ListView(
            padding: const EdgeInsets.all(24),
            children: [
              const SizedBox(height: 56),
              const Text('Order History',
                  style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900)),
              const SizedBox(height: 18),
              if (!ref.watch(isSignedInProvider))
                const Text('Login to view your pizza, drinks and food orders.')
              else if (items.isEmpty)
                const Text('No orders yet. Order from any category!')
              else
                for (final order in items)
                  Card(
                    child: ListTile(
                      title: Text(order.restaurantName,
                          style: const TextStyle(fontWeight: FontWeight.w800)),
                      subtitle: Text(
                          '${dateFormat.format(order.placedAt)}\n${order.itemsSummary}\n${formatter.format(order.totalAmount)}'),
                      trailing: FilledButton(
                          onPressed: () =>
                              context.push('/tracking/${order.id}'),
                          child: const Text('Track')),
                    ),
                  ),
            ],
          ),
        ),
      ),
    );
  }
}

class OrderTrackingPage extends ConsumerWidget {
  const OrderTrackingPage({
    required this.id,
    this.fromSuccess = false,
    super.key,
  });
  final String id;
  final bool fromSuccess;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final order = ref.watch(orderDetailProvider(id));
    final formatter = NumberFormat.currency(
        locale: 'en_PK', symbol: 'PKR ', decimalDigits: 0);

    return Scaffold(
      appBar: AppBar(
        leading: GbBackButton(
          popIfPossible: !fromSuccess,
        ),
        title: Text('Order #${order.valueOrNull?.orderNumber ?? id}'),
      ),
      body: order.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text(e.toString())),
        data: (data) {
          if (data == null) return const Center(child: Text('Order not found'));
          return ListView(
            padding: const EdgeInsets.all(24),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    data.status.replaceAll('_', ' ').toUpperCase(),
                    style: const TextStyle(
                        fontSize: 24,
                        fontWeight: FontWeight.w900,
                        color: AppColors.burnt),
                  ),
                ),
              ),
              Card(
                child: ListTile(
                  title: Text(data.restaurantName,
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                  subtitle: Text(data.itemsSummary),
                  trailing: Text(formatter.format(data.totalAmount),
                      style: const TextStyle(fontWeight: FontWeight.w800)),
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class PaymentSuccessPage extends ConsumerWidget {
  const PaymentSuccessPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final orderId = ref.watch(lastPlacedOrderIdProvider);
    final order = orderId == null
        ? const AsyncValue<OrderSummary?>.data(null)
        : ref.watch(orderDetailProvider(orderId));
    final formatter = NumberFormat.currency(
        locale: 'en_PK', symbol: 'PKR ', decimalDigits: 0);

    return Scaffold(
      body: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const CircleAvatar(
                radius: 68,
                backgroundColor: AppColors.burnt,
                child: Icon(Icons.check, color: Colors.white, size: 58)),
            const SizedBox(height: 34),
            const Text('Order Placed Successfully!',
                textAlign: TextAlign.center,
                style: TextStyle(
                    fontSize: 30,
                    fontWeight: FontWeight.w900,
                    color: AppColors.burnt)),
            const SizedBox(height: 16),
            const Text('Your order is being prepared. Track it from My Orders.',
                textAlign: TextAlign.center),
            const SizedBox(height: 34),
            order.when(
              loading: () => const CircularProgressIndicator(),
              error: (_, __) => const SizedBox.shrink(),
              data: (data) => data == null
                  ? const SizedBox.shrink()
                  : Card(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          children: [
                            _BillRow('Order ID', data.orderNumber),
                            _BillRow('Restaurant', data.restaurantName),
                            _BillRow(
                                'Total', formatter.format(data.totalAmount),
                                strong: true),
                          ],
                        ),
                      ),
                    ),
            ),
            const SizedBox(height: 24),
            if (orderId != null)
              GBButton(
                  label: 'Track My Order',
                  icon: Icons.local_shipping,
                  onPressed: () =>
                      context.go('/tracking/$orderId?from=success')),
            TextButton(
                onPressed: () => context.go('/'),
                child: const Text('Back to Home')),
          ],
        ),
      ),
    );
  }
}

class _BillRow extends StatelessWidget {
  const _BillRow(this.label, this.value, {this.strong = false});
  final String label;
  final String value;
  final bool strong;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Expanded(
                child: Text(label,
                    style: TextStyle(
                        fontSize: strong ? 18 : 15,
                        fontWeight:
                            strong ? FontWeight.w900 : FontWeight.w400))),
            Text(value,
                style: TextStyle(
                    fontSize: strong ? 18 : 15,
                    fontWeight: FontWeight.w900,
                    color: strong ? AppColors.burnt : null)),
          ],
        ),
      );
}
