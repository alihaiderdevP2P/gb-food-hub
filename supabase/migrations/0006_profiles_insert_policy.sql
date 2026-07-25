-- Fix: client signup upsert failed with
--   "new row violates row-level security policy for table profiles"
-- because profiles had SELECT/UPDATE RLS only (no INSERT).
-- PostgREST upsert requires INSERT privilege even on conflict.
--
-- Primary profile creation remains handle_new_user() (0004).
-- This policy lets an authenticated user upsert their own customer row.

drop policy if exists "profiles insert own customer" on public.profiles;

create policy "profiles insert own customer"
  on public.profiles
  for insert
  with check (
    id = auth.uid()
    and role = 'customer'
  );

-- Ensure auth → profiles trigger exists (idempotent re-apply of 0004).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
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
    'customer'
  )
  on conflict (id) do update set
    full_name = excluded.full_name,
    email = excluded.email,
    phone = coalesce(excluded.phone, public.profiles.phone);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill profiles for auth users who signed up before the policy/trigger worked.
insert into public.profiles (id, full_name, email, phone, role)
select
  u.id,
  coalesce(
    u.raw_user_meta_data->>'full_name',
    u.raw_user_meta_data->>'name',
    split_part(coalesce(u.email, 'user'), '@', 1)
  ),
  coalesce(u.email, u.raw_user_meta_data->>'email', ''),
  u.raw_user_meta_data->>'phone',
  'customer'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;
