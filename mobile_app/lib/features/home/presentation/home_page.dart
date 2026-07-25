import 'dart:async';

import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:gb_foodhub/core/layout/responsive_content.dart';
import 'package:gb_foodhub/core/theme/app_theme.dart';
import 'package:gb_foodhub/core/widgets/app_drawer.dart';
import 'package:gb_foodhub/core/routing/navigation_helpers.dart';
import 'package:gb_foodhub/core/widgets/gb_back_button.dart';
import 'package:gb_foodhub/core/widgets/shell_scaffold.dart';
import 'package:gb_foodhub/features/auth/presentation/auth_providers.dart';
import 'package:gb_foodhub/features/cart/presentation/cart_helpers.dart';
import 'package:gb_foodhub/features/cart/presentation/cart_providers.dart';
import 'package:gb_foodhub/features/favorites/presentation/favorites_providers.dart';
import 'package:gb_foodhub/features/home/presentation/catalog_providers.dart';
import 'package:gb_foodhub/shared/models/catalog.dart';
import 'package:go_router/go_router.dart';

class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    return ShellScaffold(
      index: 0,
      onTap: (i) => _go(context, i),
      drawer: const AppDrawer(),
      child: const _HomeBody(),
    );
  }
}

void _go(BuildContext context, int i) {
  final paths = ['/', '/search', '/orders', '/favorites', '/profile'];
  context.go(paths[i]);
}

class _HomeBody extends ConsumerWidget {
  const _HomeBody();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final profile = ref.watch(currentProfileProvider).valueOrNull;
    final categoriesAsync = ref.watch(categoriesProvider);
    final selectedCategoryId = ref.watch(selectedCategoryIdProvider);
    final restaurantsAsync = ref.watch(restaurantsProvider(selectedCategoryId));
    final featuredAsync = ref.watch(featuredRestaurantsProvider);
    final bannersAsync = ref.watch(promoBannersProvider);
    final greeting = profile?.fullName.split(' ').first ?? 'Guest';

    return RefreshIndicator(
      onRefresh: () async {
        invalidateCatalogData(ref);
        await ref.read(catalogSyncProvider.future);
      },
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverAppBar(
            title: const Text('GB FoodHub', style: TextStyle(fontWeight: FontWeight.w800)),
            leading: Builder(
              builder: (context) => IconButton(
                icon: const Icon(Icons.menu),
                onPressed: () => Scaffold.of(context).openDrawer(),
              ),
            ),
            actions: [
              IconButton(
                icon: const Icon(Icons.notifications_outlined),
                onPressed: () => context.push('/notifications'),
              ),
              const CartIconButton(),
            ],
          ),
          SliverToBoxAdapter(
            child: ResponsiveContent(
              padding: EdgeInsets.all(responsivePadding(context)),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Hello, $greeting!', style: const TextStyle(color: Colors.grey)),
                  const Text('Gilgit, PK', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                  SizedBox(height: responsivePadding(context)),
                  TextField(
                    readOnly: true,
                    onTap: () => context.go('/search'),
                    decoration: const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: "Search for 'Mamtoo' or 'Apricot'...",
                    ),
                  ),
                  const SizedBox(height: 24),
                  bannersAsync.when(
                    loading: () => const _HorizontalLoader(height: 170),
                    error: (e, _) => _ErrorText(message: e.toString()),
                    data: (banners) => _PromoBannerSlider(
                      banners: banners.isEmpty ? _fallbackPromoBanners : banners,
                    ),
                  ),
                  const SizedBox(height: 32),
                  _SectionHeader(
                    title: 'Explore Categories',
                    action: 'View All',
                    onAction: () => context.push('/restaurants'),
                  ),
                  const SizedBox(height: 14),
                  categoriesAsync.when(
                    loading: () => const _HorizontalLoader(height: 96),
                    error: (e, _) => _ErrorText(message: e.toString()),
                    data: (categories) => SizedBox(
                      height: 96,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        children: [
                          _CategoryChip(
                            label: 'All',
                            icon: Icons.apps,
                            active: selectedCategoryId == null,
                            onTap: () => ref.read(selectedCategoryIdProvider.notifier).state = null,
                          ),
                          for (final category in categories)
                            _CategoryChip(
                              label: category.name,
                              icon: category.iconData,
                              active: selectedCategoryId == category.id,
                              onTap: () => ref.read(selectedCategoryIdProvider.notifier).state = category.id,
                            ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 28),
                  _SectionHeader(
                    title: 'Featured Restaurants',
                    action: 'See More',
                    onAction: () => context.push('/restaurants'),
                  ),
                  const SizedBox(height: 14),
                  featuredAsync.when(
                    loading: () => const _HorizontalLoader(height: 260),
                    error: (e, _) => _ErrorText(message: e.toString()),
                    data: (restaurants) => restaurants.isEmpty
                        ? const _EmptyText('No featured restaurants yet.')
                        : _RestaurantSlider(restaurants: restaurants),
                  ),
                  const SizedBox(height: 28),
                  _SectionHeader(
                    title: 'Restaurants Near You',
                    action: 'View Map',
                    onAction: () => context.push('/restaurants'),
                  ),
                  const SizedBox(height: 14),
                  restaurantsAsync.when(
                    loading: () => const _HorizontalLoader(height: 260),
                    error: (e, _) => _ErrorText(message: e.toString()),
                    data: (restaurants) => restaurants.isEmpty
                        ? const _EmptyText('No restaurants match this category.')
                        : _RestaurantSlider(restaurants: restaurants),
                  ),
                  SizedBox(height: responsivePadding(context) + 8),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PromoBannerSlider extends StatefulWidget {
  const _PromoBannerSlider({required this.banners});
  final List<PromoBanner> banners;

  @override
  State<_PromoBannerSlider> createState() => _PromoBannerSliderState();
}

class _PromoBannerSliderState extends State<_PromoBannerSlider> {
  late final PageController _controller;
  Timer? _autoPlay;
  int _index = 0;

  @override
  void initState() {
    super.initState();
    _controller = PageController();
    if (widget.banners.length > 1) {
      _autoPlay = Timer.periodic(const Duration(seconds: 4), (_) {
        if (!mounted || !_controller.hasClients) return;
        final next = (_index + 1) % widget.banners.length;
        _controller.animateToPage(
          next,
          duration: const Duration(milliseconds: 420),
          curve: Curves.easeOutCubic,
        );
      });
    }
  }

  @override
  void dispose() {
    _autoPlay?.cancel();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final narrow = MediaQuery.sizeOf(context).width < 520;
    final height = narrow ? null : 170.0;

    return Column(
      children: [
        SizedBox(
          height: height ?? (MediaQuery.sizeOf(context).width * 0.72).clamp(220.0, 320.0),
          child: PageView.builder(
            controller: _controller,
            itemCount: widget.banners.length,
            onPageChanged: (value) => setState(() => _index = value),
            itemBuilder: (context, index) {
              final banner = widget.banners[index];
              return _PromoBannerSlide(
                banner: banner,
                narrow: narrow,
                onTap: () {
                  final path = banner.ctaPath.trim().isEmpty ? '/restaurants' : banner.ctaPath;
                  context.push(path);
                },
              );
            },
          ),
        ),
        if (widget.banners.length > 1) ...[
          const SizedBox(height: 12),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (var i = 0; i < widget.banners.length; i++)
                AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  margin: const EdgeInsets.symmetric(horizontal: 4),
                  width: i == _index ? 18 : 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: i == _index ? AppColors.burnt : const Color(0xFFD1D5DB),
                    borderRadius: BorderRadius.circular(99),
                  ),
                ),
            ],
          ),
        ],
      ],
    );
  }
}

class _PromoBannerSlide extends StatelessWidget {
  const _PromoBannerSlide({
    required this.banner,
    required this.narrow,
    required this.onTap,
  });

  final PromoBanner banner;
  final bool narrow;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final text = Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text(
          banner.title,
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
          style: TextStyle(
            color: Colors.white,
            fontSize: narrow ? 17 : 18,
            fontWeight: FontWeight.w800,
          ),
        ),
        if (banner.subtitle.trim().isNotEmpty) ...[
          const SizedBox(height: 6),
          Text(
            banner.subtitle,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: Colors.white.withValues(alpha: 0.92),
              fontSize: narrow ? 13 : 14,
              fontWeight: FontWeight.w500,
            ),
          ),
        ],
      ],
    );

    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(28),
        child: Ink(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(28),
            gradient: const LinearGradient(colors: [AppColors.orange, AppColors.burnt]),
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(28),
            child: narrow
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Padding(padding: const EdgeInsets.all(20), child: text),
                      Expanded(
                        child: CachedNetworkImage(
                          imageUrl: banner.imageUrl,
                          fit: BoxFit.cover,
                          width: double.infinity,
                        ),
                      ),
                    ],
                  )
                : Row(
                    children: [
                      Expanded(child: Padding(padding: const EdgeInsets.all(24), child: text)),
                      Expanded(
                        child: CachedNetworkImage(
                          imageUrl: banner.imageUrl,
                          fit: BoxFit.cover,
                          height: double.infinity,
                        ),
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }
}

const _fallbackPromoBanners = [
  PromoBanner(
    id: 'fallback-1',
    title: '30% OFF Traditional Dishes',
    subtitle: 'Enjoy the authentic taste of Gilgit today.',
    imageUrl: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=900&q=80',
  ),
  PromoBanner(
    id: 'fallback-2',
    title: 'Fresh Hunza Apricot Specials',
    subtitle: 'Seasonal valley flavors delivered to your door.',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80',
  ),
];

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({required this.title, required this.action, this.onAction});
  final String title;
  final String action;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) => Row(
        children: [
          Expanded(
            child: Text(
              title,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800),
            ),
          ),
          TextButton(
            onPressed: onAction,
            child: Text(action, style: const TextStyle(color: AppColors.burnt, fontWeight: FontWeight.w600)),
          ),
        ],
      );
}

class _CategoryChip extends StatelessWidget {
  const _CategoryChip({
    required this.label,
    required this.icon,
    required this.active,
    required this.onTap,
  });

  final String label;
  final IconData icon;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(right: 18),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(18),
          child: SizedBox(
            width: 72,
            child: Column(
              children: [
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    color: active ? AppColors.burnt : const Color(0xFFEFEFF1),
                    borderRadius: BorderRadius.circular(18),
                  ),
                  child: Icon(icon, color: active ? Colors.white : Colors.grey),
                ),
                const SizedBox(height: 8),
                Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 12,
                    color: active ? AppColors.burnt : Colors.grey.shade700,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
}

class _RestaurantSlider extends StatefulWidget {
  const _RestaurantSlider({required this.restaurants});
  final List<Restaurant> restaurants;

  @override
  State<_RestaurantSlider> createState() => _RestaurantSliderState();
}

class _RestaurantSliderState extends State<_RestaurantSlider> {
  PageController? _controller;
  double _fraction = 0.86;
  int _index = 0;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final width = MediaQuery.sizeOf(context).width;
    final nextFraction = width >= 900 ? 0.48 : width >= 600 ? 0.62 : 0.86;
    if (_controller == null || nextFraction != _fraction) {
      final page = (_controller?.hasClients ?? false)
          ? (_controller!.page?.round() ?? _index)
          : _index;
      _controller?.dispose();
      _fraction = nextFraction;
      _controller = PageController(viewportFraction: _fraction, initialPage: page);
    }
  }

  @override
  void dispose() {
    _controller?.dispose();
    super.dispose();
  }

  void _goTo(int page) {
    final clamped = page.clamp(0, widget.restaurants.length - 1);
    _controller?.animateToPage(
      clamped,
      duration: const Duration(milliseconds: 280),
      curve: Curves.easeOut,
    );
  }

  @override
  Widget build(BuildContext context) {
    final controller = _controller;
    if (controller == null) return const SizedBox.shrink();

    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            _CarouselButton(icon: Icons.chevron_left, onTap: () => _goTo(_index - 1)),
            const SizedBox(width: 8),
            _CarouselButton(icon: Icons.chevron_right, onTap: () => _goTo(_index + 1)),
          ],
        ),
        const SizedBox(height: 8),
        SizedBox(
          height: 260,
          child: PageView.builder(
            controller: controller,
            itemCount: widget.restaurants.length,
            onPageChanged: (value) => setState(() => _index = value),
            padEnds: false,
            itemBuilder: (context, index) {
              return Padding(
                padding: EdgeInsets.only(right: index == widget.restaurants.length - 1 ? 0 : 14),
                child: _RestaurantCard(restaurant: widget.restaurants[index]),
              );
            },
          ),
        ),
      ],
    );
  }
}

class _CarouselButton extends StatelessWidget {
  const _CarouselButton({required this.icon, required this.onTap});
  final IconData icon;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Material(
        color: const Color(0xFF6B7280),
        shape: const CircleBorder(),
        child: InkWell(
          customBorder: const CircleBorder(),
          onTap: onTap,
          child: SizedBox(width: 36, height: 36, child: Icon(icon, color: Colors.white, size: 22)),
        ),
      );
}

class _RestaurantCard extends StatelessWidget {
  const _RestaurantCard({required this.restaurant});
  final Restaurant restaurant;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () => context.push('/restaurant/${restaurant.id}'),
      child: SizedBox(
        width: double.infinity,
        child: Card(
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              CachedNetworkImage(
                imageUrl: restaurant.imageUrl,
                height: 145,
                width: double.infinity,
                fit: BoxFit.cover,
              ),
              Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      restaurant.name,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
                    ),
                    Text(
                      '${restaurant.cuisine} • ${restaurant.eta}',
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NearbyTile extends ConsumerWidget {
  const _NearbyTile({required this.restaurant});
  final Restaurant restaurant;

  Future<void> _toggleFavorite(BuildContext context, WidgetRef ref) async {
    final signedIn = ref.read(isSignedInProvider);
    if (!signedIn) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('Sign in to save favorites'),
            action: SnackBarAction(label: 'Login', onPressed: () => context.push('/login')),
          ),
        );
      }
      return;
    }

    try {
      await toggleFavoriteRestaurant(ref, restaurant.id);
    } catch (e) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Could not update favorite: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final favoriteIds = ref.watch(favoriteRestaurantIdsProvider).valueOrNull ?? {};
    final isFavorite = favoriteIds.contains(restaurant.id);

    return Card(
      margin: const EdgeInsets.only(bottom: 14),
      child: ListTile(
        contentPadding: const EdgeInsets.all(12),
        leading: ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: CachedNetworkImage(
            imageUrl: restaurant.imageUrl,
            width: 78,
            height: 78,
            fit: BoxFit.cover,
          ),
        ),
        title: Text(restaurant.name, style: const TextStyle(fontWeight: FontWeight.w800)),
        subtitle: Text(
          '${restaurant.cuisine}\n★ ${restaurant.rating} • ${restaurant.deliveryFee}',
          maxLines: 2,
          overflow: TextOverflow.ellipsis,
        ),
        trailing: IconButton(
          icon: Icon(isFavorite ? Icons.favorite : Icons.favorite_border, color: AppColors.burnt),
          onPressed: () => _toggleFavorite(context, ref),
        ),
        onTap: () => context.push('/restaurant/${restaurant.id}'),
      ),
    );
  }
}

class _HorizontalLoader extends StatelessWidget {
  const _HorizontalLoader({required this.height});
  final double height;

  @override
  Widget build(BuildContext context) => SizedBox(
        height: height,
        child: const Center(child: CircularProgressIndicator()),
      );
}

class _ErrorText extends StatelessWidget {
  const _ErrorText({required this.message});
  final String message;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Text(message, style: const TextStyle(color: Colors.red)),
      );
}

class _EmptyText extends StatelessWidget {
  const _EmptyText(this.message);
  final String message;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Text(message, style: const TextStyle(color: Colors.grey)),
      );
}

class SearchPage extends ConsumerStatefulWidget {
  const SearchPage({super.key});

  @override
  ConsumerState<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends ConsumerState<SearchPage> {
  final _controller = TextEditingController();

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final query = _controller.text;
    final results = ref.watch(foodSearchProvider(query));

    return ShellScaffold(
      index: 1,
      onTap: (i) => _go(context, i),
      child: ResponsiveContent(
        padding: EdgeInsets.all(responsivePadding(context)),
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            const SizedBox(height: 56),
            const Text('Search', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
            const SizedBox(height: 18),
            TextField(
              controller: _controller,
              autofocus: true,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                hintText: 'Search for food, restaurants, or dishes...',
              ),
            ),
            const SizedBox(height: 24),
            results.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => _ErrorText(message: e.toString()),
              data: (foods) => foods.isEmpty
                  ? const _EmptyText('No dishes found.')
                  : Column(
                      children: [
                        for (final food in foods) _FoodTile(food: food),
                      ],
                    ),
            ),
          ],
        ),
      ),
    );
  }
}

class RestaurantListingPage extends ConsumerWidget {
  const RestaurantListingPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedCategoryId = ref.watch(selectedCategoryIdProvider);
    final restaurants = ref.watch(restaurantsProvider(selectedCategoryId));

    return ShellScaffold(
      index: 1,
      onTap: (i) => _go(context, i),
      child: ResponsiveContent(
        padding: EdgeInsets.all(responsivePadding(context)),
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            const SizedBox(height: 56),
            Row(
              children: [
                IconButton(
                  icon: const Icon(Icons.arrow_back),
                  onPressed: () => navigateBack(context),
                ),
                const Expanded(
                  child: Text('Restaurants in Gilgit', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
                ),
              ],
            ),
            const SizedBox(height: 18),
            restaurants.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => _ErrorText(message: e.toString()),
              data: (items) => items.isEmpty
                  ? const _EmptyText('No restaurants available.')
                  : Column(children: [for (final r in items) _NearbyTile(restaurant: r)]),
            ),
          ],
        ),
      ),
    );
  }
}

class FavoritesPage extends ConsumerWidget {
  const FavoritesPage({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final signedIn = ref.watch(isSignedInProvider);
    final favorites = ref.watch(favoriteRestaurantsProvider);

    return ShellScaffold(
      index: 3,
      onTap: (i) => _go(context, i),
      child: ResponsiveContent(
        padding: EdgeInsets.all(responsivePadding(context)),
        child: ListView(
          padding: EdgeInsets.zero,
          children: [
            const SizedBox(height: 56),
            const Text('Your Favorites', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
            const SizedBox(height: 18),
            if (!signedIn)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Column(
                    children: [
                      const Text('Sign in to save and view your favorite restaurants.'),
                      const SizedBox(height: 16),
                      FilledButton(onPressed: () => context.push('/login'), child: const Text('Login')),
                    ],
                  ),
                ),
              )
            else
              favorites.when(
                loading: () => const Center(child: Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator())),
                error: (e, _) => _ErrorText(message: e.toString()),
                data: (items) => items.isEmpty
                    ? const _EmptyText('Tap the heart on a restaurant to save it here.')
                    : Column(children: [for (final r in items) _NearbyTile(restaurant: r)]),
              ),
          ],
        ),
      ),
    );
  }
}

class NotificationsPage extends StatelessWidget {
  const NotificationsPage({super.key});

  static const _items = [
    _NotificationItem(
      title: 'Order Out for Delivery',
      body: 'Your order from GB Kitchen is on the way.',
      icon: Icons.delivery_dining,
      time: '2 min ago',
    ),
    _NotificationItem(
      title: 'Weekend Feast',
      body: '30% off traditional dishes this weekend only.',
      icon: Icons.local_offer,
      time: '1 hr ago',
    ),
    _NotificationItem(
      title: 'Security Update',
      body: 'We improved account security. No action needed.',
      icon: Icons.shield_outlined,
      time: 'Yesterday',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: const GbBackButton(),
        title: const Text('Notifications'),
      ),
      body: ResponsiveContent(
        padding: EdgeInsets.all(responsivePadding(context)),
        child: ListView.separated(
          padding: EdgeInsets.zero,
          itemCount: _items.length,
          separatorBuilder: (_, __) => const SizedBox(height: 12),
          itemBuilder: (_, index) {
            final item = _items[index];
            return Card(
              child: ListTile(
                contentPadding: const EdgeInsets.all(16),
                leading: CircleAvatar(
                  backgroundColor: AppColors.orange.withValues(alpha: 0.15),
                  child: Icon(item.icon, color: AppColors.burnt),
                ),
                title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w800)),
                subtitle: Text('${item.body}\n${item.time}'),
                isThreeLine: true,
              ),
            );
          },
        ),
      ),
    );
  }
}

class _NotificationItem {
  const _NotificationItem({
    required this.title,
    required this.body,
    required this.icon,
    required this.time,
  });

  final String title;
  final String body;
  final IconData icon;
  final String time;
}

class RestaurantDetailsPage extends ConsumerWidget {
  const RestaurantDetailsPage({required this.id, super.key});
  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final restaurant = ref.watch(restaurantProvider(id));
    final menu = ref.watch(restaurantMenuProvider(id));

    return restaurant.when(
      loading: () => const Scaffold(body: Center(child: CircularProgressIndicator())),
      error: (e, _) => Scaffold(appBar: AppBar(), body: _ErrorText(message: e.toString())),
      data: (data) {
        if (data == null) {
          return Scaffold(appBar: AppBar(), body: const _EmptyText('Restaurant not found.'));
        }
        return Scaffold(
          body: CustomScrollView(
            slivers: [
              SliverAppBar(
                expandedHeight: 300,
                pinned: true,
                leading: const GbBackButton(),
                actions: [
                  _RestaurantFavoriteButton(restaurantId: data.id),
                ],
                flexibleSpace: FlexibleSpaceBar(
                  background: CachedNetworkImage(imageUrl: data.imageUrl, fit: BoxFit.cover),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.all(20),
                sliver: SliverList.list(
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(data.name, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
                            Text('${data.cuisine}\n★ ${data.rating} • ${data.eta} • ${data.deliveryFee}'),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 18),
                    const Text('Menu', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                    menu.when(
                      loading: () => const Padding(padding: EdgeInsets.all(24), child: CircularProgressIndicator()),
                      error: (e, _) => _ErrorText(message: e.toString()),
                      data: (items) => items.isEmpty
                          ? const _EmptyText('No menu items available.')
                          : Column(children: [for (final item in items) _FoodTile(food: item, restaurantName: data.name, deliveryFee: _parseDeliveryFee(data.deliveryFee))]),
                    ),
                  ],
                ),
              ),
            ],
          ),
          bottomNavigationBar: Consumer(
            builder: (context, ref, _) {
              final count = ref.watch(cartProvider.select((c) => c.itemCount));
              return Padding(
                padding: const EdgeInsets.all(20),
                child: FilledButton(
                  onPressed: () => context.push('/cart'),
                  child: Text(count > 0 ? 'View Cart ($count items)' : 'View Cart'),
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class _RestaurantFavoriteButton extends ConsumerWidget {
  const _RestaurantFavoriteButton({required this.restaurantId});
  final String restaurantId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final favoriteIds = ref.watch(favoriteRestaurantIdsProvider).valueOrNull ?? {};
    final isFavorite = favoriteIds.contains(restaurantId);

    return IconButton(
      icon: Icon(isFavorite ? Icons.favorite : Icons.favorite_border),
      onPressed: () async {
        if (!ref.read(isSignedInProvider)) {
          if (context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(
                content: const Text('Sign in to save favorites'),
                action: SnackBarAction(label: 'Login', onPressed: () => context.push('/login')),
              ),
            );
          }
          return;
        }
        try {
          await toggleFavoriteRestaurant(ref, restaurantId);
        } catch (e) {
          if (context.mounted) {
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text('Could not update favorite: $e')),
            );
          }
        }
      },
    );
  }
}

class FoodDetailsPage extends ConsumerWidget {
  const FoodDetailsPage({required this.id, super.key});
  final String id;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final itemAsync = ref.watch(foodItemProvider(id));

    return itemAsync.when(
      loading: () => const Scaffold(body: Center(child: CircularProgressIndicator())),
      error: (e, _) => Scaffold(appBar: AppBar(), body: _ErrorText(message: e.toString())),
      data: (item) {
        if (item == null) {
          return Scaffold(appBar: AppBar(), body: const _EmptyText('Dish not found.'));
        }
        return Scaffold(
          body: CustomScrollView(
            slivers: [
              SliverAppBar(
                expandedHeight: 340,
                leading: const GbBackButton(),
                flexibleSpace: FlexibleSpaceBar(
                  background: CachedNetworkImage(imageUrl: item.imageUrl, fit: BoxFit.cover),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.all(20),
                sliver: SliverList.list(
                  children: [
                    Card(
                      child: Padding(
                        padding: const EdgeInsets.all(24),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Expanded(
                                  child: Text(
                                    item.name,
                                    style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900),
                                  ),
                                ),
                                Text(
                                  'PKR\n${item.price}',
                                  style: const TextStyle(fontSize: 24, color: AppColors.burnt, fontWeight: FontWeight.w900),
                                ),
                              ],
                            ),
                            const Divider(height: 32),
                            const Text('DESCRIPTION', style: TextStyle(color: AppColors.burnt, fontWeight: FontWeight.w800)),
                            Text(item.description),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
          bottomNavigationBar: Consumer(
            builder: (context, ref, _) {
              final restaurant = ref.watch(restaurantProvider(item.restaurantId)).valueOrNull;
              return Padding(
                padding: const EdgeInsets.all(20),
                child: FilledButton(
                  onPressed: () => addFoodToCart(
                    context,
                    ref,
                    item: item,
                    restaurantName: restaurant?.name,
                    deliveryFee: restaurant == null ? 150 : _parseDeliveryFee(restaurant.deliveryFee),
                  ),
                  child: Text('Add to Cart • PKR ${item.price}'),
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class _FoodTile extends ConsumerWidget {
  const _FoodTile({required this.food, this.restaurantName, this.deliveryFee = 150});
  final FoodItem food;
  final String? restaurantName;
  final int deliveryFee;

  @override
  Widget build(BuildContext context, WidgetRef ref) => Card(
        child: ListTile(
          contentPadding: const EdgeInsets.all(14),
          leading: ClipRRect(
            borderRadius: BorderRadius.circular(12),
            child: CachedNetworkImage(imageUrl: food.imageUrl, width: 96, height: 72, fit: BoxFit.cover),
          ),
          title: Text(food.name, style: const TextStyle(fontWeight: FontWeight.w800)),
          subtitle: Text(
            '${food.categoryName ?? food.description}\nPKR ${food.price}',
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
          ),
          trailing: IconButton.filled(
            onPressed: () => addFoodToCart(context, ref, item: food, restaurantName: restaurantName, deliveryFee: deliveryFee),
            icon: const Icon(Icons.add),
          ),
          onTap: () => context.push('/food/${food.id}'),
        ),
      );
}

int _parseDeliveryFee(String value) {
  if (value.toLowerCase().contains('free')) return 0;
  final match = RegExp(r'(\d+)').firstMatch(value);
  return match == null ? 150 : int.parse(match.group(1)!);
}
