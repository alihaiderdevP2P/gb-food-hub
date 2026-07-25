-- Home promo banner slides managed by platform admins.

create table if not exists public.promo_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text,
  image_url text not null,
  cta_path text not null default '/restaurants',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.promo_banners enable row level security;

create policy "promo banners public read active"
  on public.promo_banners for select
  using (is_active or public.is_admin());

create policy "promo banners admin manage"
  on public.promo_banners for all
  using (public.is_admin())
  with check (public.is_admin());

insert into public.promo_banners (title, subtitle, image_url, cta_path, sort_order, is_active)
select *
from (
  values
    (
      '30% OFF Traditional Dishes',
      'Enjoy the authentic taste of Gilgit today.',
      'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=900&q=80',
      '/restaurants',
      1,
      true
    ),
    (
      'Fresh Hunza Apricot Specials',
      'Seasonal valley flavors delivered to your door.',
      'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80',
      '/restaurants',
      2,
      true
    ),
    (
      'Free Delivery This Weekend',
      'Order from featured kitchens across Gilgit.',
      'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=900&q=80',
      '/restaurants',
      3,
      true
    )
) as seed(title, subtitle, image_url, cta_path, sort_order, is_active)
where not exists (select 1 from public.promo_banners limit 1);
