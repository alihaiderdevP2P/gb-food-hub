create extension if not exists "pgcrypto";

create type public.user_role as enum ('customer', 'restaurant_owner', 'restaurant_staff', 'cashier', 'admin', 'super_admin');
create type public.order_status as enum ('pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled', 'refunded');
create type public.payment_status as enum ('pending', 'paid', 'failed', 'refunded');
create type public.payment_method as enum ('cod', 'card', 'stripe', 'jazzcash', 'easypaisa');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text unique not null,
  phone text,
  avatar_url text,
  role public.user_role not null default 'customer',
  reward_points int not null default 0 check (reward_points >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  slug text unique not null,
  description text,
  cuisine text not null,
  address text not null,
  city text not null default 'Gilgit',
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  phone text,
  image_url text,
  cover_url text,
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  delivery_fee int not null default 0 check (delivery_fee >= 0),
  min_order_amount int not null default 0 check (min_order_amount >= 0),
  estimated_delivery_minutes int not null default 30,
  is_approved boolean not null default false,
  is_open boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.restaurant_staff (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  role public.user_role not null check (role in ('restaurant_staff', 'cashier', 'restaurant_owner')),
  created_at timestamptz not null default now(),
  unique (restaurant_id, profile_id)
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  icon text,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.food_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  description text,
  price int not null check (price > 0),
  image_url text,
  calories int,
  prep_minutes int not null default 20,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  rating numeric(2,1) not null default 0 check (rating between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  food_item_id uuid not null references public.food_items(id) on delete cascade,
  quantity int not null check (quantity > 0),
  instructions text,
  created_at timestamptz not null default now(),
  unique (cart_id, food_item_id)
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null,
  line1 text not null,
  line2 text,
  city text not null,
  phone text,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  restaurant_id uuid not null references public.restaurants(id) on delete restrict,
  address_id uuid references public.addresses(id) on delete set null,
  order_number text not null unique,
  status public.order_status not null default 'pending',
  subtotal int not null check (subtotal >= 0),
  delivery_fee int not null default 0 check (delivery_fee >= 0),
  tax_amount int not null default 0 check (tax_amount >= 0),
  discount_amount int not null default 0 check (discount_amount >= 0),
  total_amount int not null check (total_amount >= 0),
  rider_name text,
  rider_phone text,
  estimated_delivery_at timestamptz,
  placed_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  name_snapshot text not null,
  unit_price int not null check (unit_price >= 0),
  quantity int not null check (quantity > 0),
  instructions text
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method public.payment_method not null default 'cod',
  status public.payment_status not null default 'pending',
  amount int not null check (amount >= 0),
  provider_reference text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index idx_payments_provider_reference_unique
on public.payments(provider_reference)
where provider_reference is not null;

create table public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((restaurant_id is not null) <> (food_item_id is not null)),
  unique (user_id, restaurant_id),
  unique (user_id, food_item_id)
);

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  body text not null,
  photo_urls text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'system',
  data jsonb not null default '{}',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.pos_invoices (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  cashier_id uuid not null references public.profiles(id) on delete restrict,
  invoice_number text not null unique,
  table_label text,
  subtotal int not null default 0,
  tax_amount int not null default 0,
  total_amount int not null default 0,
  payment_method public.payment_method not null default 'cod',
  payload jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table public.analytics (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  metric_date date not null,
  total_orders int not null default 0,
  gross_revenue int not null default 0,
  cancelled_orders int not null default 0,
  average_prep_minutes numeric(6,2) not null default 0,
  created_at timestamptz not null default now(),
  unique (restaurant_id, metric_date)
);

create index idx_profiles_role on public.profiles(role);
create index idx_restaurants_owner on public.restaurants(owner_id);
create index idx_restaurants_city_open on public.restaurants(city, is_open, is_approved);
create index idx_staff_profile on public.restaurant_staff(profile_id);
create index idx_food_restaurant_category on public.food_items(restaurant_id, category_id);
create index idx_orders_user on public.orders(user_id, placed_at desc);
create index idx_orders_restaurant_status on public.orders(restaurant_id, status, placed_at desc);
create index idx_notifications_user_created on public.notifications(user_id, created_at desc);
create index idx_pos_restaurant_created on public.pos_invoices(restaurant_id, created_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger restaurants_touch before update on public.restaurants for each row execute function public.touch_updated_at();
create trigger food_items_touch before update on public.food_items for each row execute function public.touch_updated_at();
create trigger carts_touch before update on public.carts for each row execute function public.touch_updated_at();
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
create trigger payments_touch before update on public.payments for each row execute function public.touch_updated_at();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'super_admin'));
$$;

create or replace function public.staff_restaurant_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select restaurant_id from public.restaurant_staff where profile_id = auth.uid()
  union
  select id from public.restaurants where owner_id = auth.uid();
$$;

alter table public.profiles enable row level security;
alter table public.restaurants enable row level security;
alter table public.restaurant_staff enable row level security;
alter table public.categories enable row level security;
alter table public.food_items enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.addresses enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.favorites enable row level security;
alter table public.reviews enable row level security;
alter table public.notifications enable row level security;
alter table public.pos_invoices enable row level security;
alter table public.analytics enable row level security;

create policy "profiles read own or admin" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "profiles insert own customer" on public.profiles for insert with check (id = auth.uid() and role = 'customer');
create policy "profiles update own or admin" on public.profiles for update using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());

create policy "restaurants public approved read" on public.restaurants for select using (is_approved or owner_id = auth.uid() or id in (select public.staff_restaurant_ids()) or public.is_admin());
create policy "restaurants owner insert" on public.restaurants for insert with check (owner_id = auth.uid() or public.is_admin());
create policy "restaurants owner update" on public.restaurants for update using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());
create policy "restaurants admin delete" on public.restaurants for delete using (public.is_admin());

create policy "staff read assigned" on public.restaurant_staff for select using (profile_id = auth.uid() or restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());
create policy "staff manage owner admin" on public.restaurant_staff for all using (restaurant_id in (select id from public.restaurants where owner_id = auth.uid()) or public.is_admin()) with check (restaurant_id in (select id from public.restaurants where owner_id = auth.uid()) or public.is_admin());

create policy "categories public read" on public.categories for select using (is_active or public.is_admin());
create policy "categories admin manage" on public.categories for all using (public.is_admin()) with check (public.is_admin());

create policy "food public read" on public.food_items for select using (is_available or restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());
create policy "food staff manage" on public.food_items for all using (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin()) with check (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());

create policy "carts owner manage" on public.carts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "cart items owner manage" on public.cart_items for all using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())) with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

create policy "addresses owner manage" on public.addresses for all using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

create policy "orders customer or restaurant read" on public.orders for select using (user_id = auth.uid() or restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());
create policy "orders customer create" on public.orders for insert with check (user_id = auth.uid());
create policy "orders restaurant update status" on public.orders for update using (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin()) with check (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());

create policy "order items related read" on public.order_items for select using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or o.restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin())));
create policy "order items customer insert" on public.order_items for insert with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));

create policy "payments related read" on public.payments for select using (exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or o.restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin())));
create policy "payments customer create" on public.payments for insert with check (exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid()));
create policy "payments admin update" on public.payments for update using (public.is_admin()) with check (public.is_admin());

create policy "favorites owner manage" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "reviews public read" on public.reviews for select using (true);
create policy "reviews customer create" on public.reviews for insert with check (user_id = auth.uid());
create policy "reviews owner admin update" on public.reviews for update using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

create policy "notifications owner read" on public.notifications for select using (user_id = auth.uid() or public.is_admin());
create policy "notifications owner update" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "notifications admin insert" on public.notifications for insert with check (public.is_admin());

create policy "pos cashier assigned" on public.pos_invoices for all using (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin()) with check (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());
create policy "analytics restaurant or admin" on public.analytics for select using (restaurant_id in (select public.staff_restaurant_ids()) or public.is_admin());
create policy "analytics admin manage" on public.analytics for all using (public.is_admin()) with check (public.is_admin());

insert into public.categories (name, icon, sort_order) values
  ('Traditional', 'utensils', 1),
  ('Fast Food', 'burger', 2),
  ('Desserts', 'ice-cream', 3),
  ('Beverages', 'cup', 4),
  ('Bakery', 'bread', 5);

insert into storage.buckets (id, name, public) values
  ('food-images', 'food-images', true),
  ('restaurant-images', 'restaurant-images', true),
  ('user-avatars', 'user-avatars', true),
  ('review-photos', 'review-photos', false)
on conflict (id) do nothing;

create policy "public food image read" on storage.objects for select using (bucket_id in ('food-images', 'restaurant-images', 'user-avatars'));
create policy "review photos owner read" on storage.objects for select using (bucket_id = 'review-photos' and (owner = auth.uid() or public.is_admin()));
create policy "authenticated image upload" on storage.objects for insert with check (bucket_id in ('food-images', 'restaurant-images', 'user-avatars', 'review-photos') and auth.role() = 'authenticated');
create policy "owner image update delete" on storage.objects for update using (owner = auth.uid() or public.is_admin()) with check (owner = auth.uid() or public.is_admin());
create policy "owner image delete" on storage.objects for delete using (owner = auth.uid() or public.is_admin());

alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.analytics;
alter publication supabase_realtime add table public.pos_invoices;
