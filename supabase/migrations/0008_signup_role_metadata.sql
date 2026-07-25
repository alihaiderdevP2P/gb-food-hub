-- Allow signup metadata to set initial profile role (validated against enum).
-- Default remains customer when role is missing or invalid.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested text := lower(coalesce(new.raw_user_meta_data->>'role', 'customer'));
  assigned public.user_role := 'customer';
begin
  if requested in (
    'customer',
    'restaurant_owner',
    'restaurant_staff',
    'cashier',
    'admin',
    'super_admin'
  ) then
    assigned := requested::public.user_role;
  end if;

  insert into public.profiles (id, full_name, email, phone, role)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      split_part(coalesce(new.email, 'user'), '@', 1)
    ),
    coalesce(new.email, new.raw_user_meta_data->>'email', ''),
    new.raw_user_meta_data->>'phone',
    assigned
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    email = excluded.email,
    phone = coalesce(excluded.phone, public.profiles.phone),
    role = excluded.role;
  return new;
end;
$$;
