import 'package:flutter/material.dart';

class PromoBanner {
  factory PromoBanner.fromJson(Map<String, dynamic> json) => PromoBanner(
        id: json['id'] as String? ?? '',
        title: json['title'] as String? ?? '',
        subtitle: json['subtitle'] as String? ?? '',
        imageUrl: json['image_url'] as String? ?? _fallbackImage,
        ctaPath: json['cta_path'] as String? ?? '/restaurants',
        sortOrder: json['sort_order'] as int? ?? 0,
      );

  const PromoBanner({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.imageUrl,
    this.ctaPath = '/restaurants',
    this.sortOrder = 0,
  });

  final String id;
  final String title;
  final String subtitle;
  final String imageUrl;
  final String ctaPath;
  final int sortOrder;

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'subtitle': subtitle,
        'image_url': imageUrl,
        'cta_path': ctaPath,
        'sort_order': sortOrder,
      };
}

class Category {
  factory Category.fromJson(Map<String, dynamic> json) => Category(
        id: json['id'] as String,
        name: json['name'] as String,
        icon: json['icon'] as String?,
        sortOrder: json['sort_order'] as int? ?? 0,
      );
  const Category({
    required this.id,
    required this.name,
    this.icon,
    this.sortOrder = 0,
  });

  final String id;
  final String name;
  final String? icon;
  final int sortOrder;

  IconData get iconData {
    switch (icon) {
      case 'burger':
        return Icons.lunch_dining;
      case 'ice-cream':
        return Icons.icecream;
      case 'cup':
        return Icons.local_bar;
      case 'bread':
        return Icons.bakery_dining;
      case 'utensils':
      default:
        return Icons.restaurant;
    }
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'icon': icon,
        'sort_order': sortOrder,
      };
}

class Restaurant {
  factory Restaurant.fromJson(Map<String, dynamic> json) {
    final deliveryFee = json['delivery_fee'] as int? ?? 0;
    final minutes = json['estimated_delivery_minutes'] as int? ?? 30;
    return Restaurant(
      id: json['id'] as String,
      name: json['name'] as String,
      cuisine: json['cuisine'] as String? ?? '',
      imageUrl: json['image_url'] as String? ?? _fallbackImage,
      rating: (json['rating'] as num?)?.toDouble() ?? 0,
      eta: '$minutes-${minutes + 10} min',
      deliveryFee: deliveryFee == 0 ? 'Free Delivery' : 'PKR $deliveryFee',
      city: json['city'] as String? ?? 'Gilgit',
      isFeatured: json['is_featured'] as bool? ?? false,
      isOpen: json['is_open'] as bool? ?? true,
    );
  }
  const Restaurant({
    required this.id,
    required this.name,
    required this.cuisine,
    required this.imageUrl,
    required this.rating,
    required this.eta,
    required this.deliveryFee,
    this.city = 'Gilgit',
    this.isFeatured = false,
    this.isOpen = true,
  });

  final String id;
  final String name;
  final String cuisine;
  final String imageUrl;
  final double rating;
  final String eta;
  final String deliveryFee;
  final String city;
  final bool isFeatured;
  final bool isOpen;

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'cuisine': cuisine,
        'image_url': imageUrl,
        'rating': rating,
        'estimated_delivery_minutes': _etaStartMinutes,
        'delivery_fee': _deliveryFeeAmount,
        'city': city,
        'is_featured': isFeatured,
        'is_open': isOpen,
      };

  int get _etaStartMinutes {
    final match = RegExp(r'^(\d+)').firstMatch(eta);
    return int.tryParse(match?.group(1) ?? '') ?? 30;
  }

  int get _deliveryFeeAmount {
    if (deliveryFee.toLowerCase().contains('free')) return 0;
    final match = RegExp(r'(\d+)').firstMatch(deliveryFee);
    return int.tryParse(match?.group(1) ?? '') ?? 0;
  }
}

class FoodItem {
  factory FoodItem.fromJson(Map<String, dynamic> json) {
    final category = json['categories'];
    return FoodItem(
      id: json['id'] as String,
      restaurantId: json['restaurant_id'] as String,
      name: json['name'] as String,
      description: json['description'] as String? ?? '',
      imageUrl: json['image_url'] as String? ?? _fallbackImage,
      price: json['price'] as int? ?? 0,
      rating: (json['rating'] as num?)?.toDouble() ?? 0,
      categoryName: category is Map ? category['name'] as String? : null,
      categoryId: json['category_id'] as String?,
      isFeatured: json['is_featured'] as bool? ?? false,
    );
  }
  const FoodItem({
    required this.id,
    required this.restaurantId,
    required this.name,
    required this.description,
    required this.imageUrl,
    required this.price,
    required this.rating,
    this.categoryName,
    this.categoryId,
    this.isFeatured = false,
  });

  final String id;
  final String restaurantId;
  final String name;
  final String description;
  final String imageUrl;
  final int price;
  final double rating;
  final String? categoryName;
  final String? categoryId;
  final bool isFeatured;

  Map<String, dynamic> toJson() => {
        'id': id,
        'restaurant_id': restaurantId,
        'name': name,
        'description': description,
        'image_url': imageUrl,
        'price': price,
        'rating': rating,
        'category_id': categoryId,
        'is_featured': isFeatured,
        if (categoryName != null) 'categories': {'name': categoryName},
      };
}

const _fallbackImage =
    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80';
