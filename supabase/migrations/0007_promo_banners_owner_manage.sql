-- Allow restaurant owners (and admins) to manage mobile home promo banners.

drop policy if exists "promo banners public read active" on public.promo_banners;
drop policy if exists "promo banners admin manage" on public.promo_banners;

create policy "promo banners public read active"
  on public.promo_banners for select
  using (
    is_active
    or public.is_admin()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'restaurant_owner'
    )
  );

create policy "promo banners owner admin manage"
  on public.promo_banners for all
  using (
    public.is_admin()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'restaurant_owner'
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'restaurant_owner'
    )
  );
