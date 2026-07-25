alter table public.restaurants
  add column if not exists is_featured boolean not null default false;

update public.restaurants
set is_featured = true
where slug = 'gilgit-branch';

update public.restaurants
set image_url = coalesce(
  image_url,
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80'
)
where slug = 'gilgit-branch';
