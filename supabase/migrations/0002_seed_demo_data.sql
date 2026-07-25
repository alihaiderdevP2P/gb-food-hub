do $$
declare
  admin_id uuid;
  rest_id uuid;
  cat_traditional uuid;
  cat_fast uuid;
  cat_desserts uuid;
  cat_beverages uuid;
  dish_chapshuro uuid;
  dish_yak uuid;
  dish_dowdo uuid;
  order1 uuid;
begin
  select id into admin_id from public.profiles where role = 'super_admin' limit 1;
  if admin_id is null then
    return;
  end if;

  select id into rest_id from public.restaurants where slug = 'gilgit-branch' limit 1;
  if rest_id is null then
    insert into public.restaurants (
      owner_id, name, slug, description, cuisine, address, city, phone,
      is_approved, is_open, delivery_fee, min_order_amount, estimated_delivery_minutes, rating
    ) values (
      admin_id,
      'Gilgit Branch',
      'gilgit-branch',
      'Flagship GB FoodHub branch serving authentic Gilgit Baltistan cuisine.',
      'Traditional GB',
      'Main Airport Road, Gilgit',
      'Gilgit',
      '+92 345 6789123',
      true,
      true,
      150,
      500,
      35,
      4.8
    ) returning id into rest_id;

    insert into public.restaurant_staff (restaurant_id, profile_id, role)
    values (rest_id, admin_id, 'restaurant_owner')
    on conflict do nothing;
  end if;

  select id into cat_traditional from public.categories where name = 'Traditional';
  select id into cat_fast from public.categories where name = 'Fast Food';
  select id into cat_desserts from public.categories where name = 'Desserts';
  select id into cat_beverages from public.categories where name = 'Beverages';

  if not exists (select 1 from public.food_items where restaurant_id = rest_id limit 1) then
    insert into public.food_items (restaurant_id, category_id, name, description, price, image_url, prep_minutes, is_available, is_featured, rating)
    values
      (rest_id, cat_traditional, 'Traditional Chapshuro', 'Hand-folded pastry with spiced minced meat.', 450, 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=300&q=80', 25, true, true, 4.9),
      (rest_id, cat_traditional, 'Spicy Yak Skewers', 'Char-grilled yak cubes with mountain herbs.', 1200, 'https://images.unsplash.com/photo-1529042410759-befb1204b468?auto=format&fit=crop&w=300&q=80', 30, true, true, 4.7),
      (rest_id, cat_traditional, 'Creamy Dowdo Soup', 'Warm noodle soup with local wheat and yak butter.', 380, 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=300&q=80', 20, true, false, 4.6),
      (rest_id, cat_fast, 'Premium Yak Burger', 'Grass-fed yak patty with apricot relish.', 850, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80', 18, true, false, 4.5),
      (rest_id, cat_desserts, 'Honey Apricot Cake', 'Layer cake with Hunza apricot glaze.', 450, 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=300&q=80', 10, true, false, 4.8),
      (rest_id, cat_traditional, 'Mantu (10 pcs)', 'Steamed dumplings with yogurt and chili oil.', 450, 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=300&q=80', 22, false, false, 4.4),
      (rest_id, cat_beverages, 'Mountain Green Tea', 'Locally sourced herbal green tea.', 180, 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=300&q=80', 5, true, false, 4.3);

    select id into dish_chapshuro from public.food_items where restaurant_id = rest_id and name = 'Traditional Chapshuro';
    select id into dish_yak from public.food_items where restaurant_id = rest_id and name = 'Spicy Yak Skewers';
    select id into dish_dowdo from public.food_items where restaurant_id = rest_id and name = 'Creamy Dowdo Soup';
  end if;

  if not exists (select 1 from public.orders where restaurant_id = rest_id limit 1) then
    insert into public.orders (
      user_id, restaurant_id, order_number, status, subtotal, delivery_fee, tax_amount, discount_amount, total_amount, placed_at
    ) values
      (admin_id, rest_id, 'FD-9021', 'preparing', 900, 150, 45, 0, 1095, now() - interval '20 minutes'),
      (admin_id, rest_id, 'FD-9020', 'delivered', 1200, 150, 60, 0, 1410, now() - interval '2 hours'),
      (admin_id, rest_id, 'FD-9019', 'pending', 1140, 150, 57, 0, 1347, now() - interval '5 minutes');

    select id into order1 from public.orders where order_number = 'FD-9021' and restaurant_id = rest_id;
    insert into public.order_items (order_id, food_item_id, name_snapshot, unit_price, quantity)
    select o.id, dish_chapshuro, 'Traditional Chapshuro', 450, 2 from public.orders o where o.order_number = 'FD-9021';

    insert into public.order_items (order_id, food_item_id, name_snapshot, unit_price, quantity)
    select o.id, dish_yak, 'Spicy Yak Skewers', 1200, 1 from public.orders o where o.order_number = 'FD-9020';

    insert into public.order_items (order_id, food_item_id, name_snapshot, unit_price, quantity)
    select o.id, dish_dowdo, 'Creamy Dowdo Soup', 380, 3 from public.orders o where o.order_number = 'FD-9019';

    insert into public.payments (order_id, method, status, amount)
    select id, 'cod', case when status = 'delivered' then 'paid'::public.payment_status else 'pending'::public.payment_status end, total_amount
    from public.orders where restaurant_id = rest_id;
  end if;

  if not exists (select 1 from public.analytics where restaurant_id = rest_id limit 1) then
    insert into public.analytics (restaurant_id, metric_date, total_orders, gross_revenue, cancelled_orders, average_prep_minutes)
    values
      (rest_id, current_date - 6, 42, 28500, 1, 24.5),
      (rest_id, current_date - 5, 58, 41200, 2, 22.0),
      (rest_id, current_date - 4, 47, 33800, 0, 25.5),
      (rest_id, current_date - 3, 71, 52800, 1, 21.0),
      (rest_id, current_date - 2, 63, 47600, 2, 23.5),
      (rest_id, current_date - 1, 89, 64200, 1, 20.0),
      (rest_id, current_date, 24, 18500, 0, 19.5);
  end if;
end $$;
