import 'package:gb_foodhub/shared/models/catalog.dart';

const imageBase = 'https://images.unsplash.com';

final demoRestaurants = [
  const Restaurant(
    id: 'karakoram-terrace',
    name: 'Karakoram Terrace Dining',
    cuisine: 'Traditional GB Cuisine • Modern Fusion',
    imageUrl: '$imageBase/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
    rating: 4.9,
    eta: '25-35 min',
    deliveryFee: 'Free Delivery',
  ),
  const Restaurant(
    id: 'mountain-delights',
    name: 'Mountain Delights',
    cuisine: 'Traditional Pakistani',
    imageUrl: '$imageBase/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
    rating: 4.8,
    eta: '25-40 min',
    deliveryFee: 'Free Delivery',
  ),
  const Restaurant(
    id: 'valley-views',
    name: 'Valley Views Cafe',
    cuisine: 'Continental & Local',
    imageUrl: '$imageBase/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=80',
    rating: 4.7,
    eta: '15-25 min',
    deliveryFee: 'PKR 50',
  ),
];

final demoFoods = [
  const FoodItem(
    id: 'chapshuro',
    restaurantId: 'karakoram-terrace',
    name: 'Authentic Chapshuro',
    description: 'Traditional meat-filled flatbread from Hunza',
    imageUrl: '$imageBase/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80',
    price: 850,
    rating: 4.9,
  ),
  const FoodItem(
    id: 'mantu',
    restaurantId: 'mountain-delights',
    name: 'Steamed Mantu (12 pcs)',
    description: 'Traditional Gilgit dumplings',
    imageUrl: '$imageBase/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=900&q=80',
    price: 850,
    rating: 4.9,
  ),
  const FoodItem(
    id: 'yak-burger',
    restaurantId: 'valley-views',
    name: 'Signature Yak Burger',
    description: 'High-altitude organic yak patty with caramelized onions',
    imageUrl: '$imageBase/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
    price: 1450,
    rating: 4.8,
  ),
];

