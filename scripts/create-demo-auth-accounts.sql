-- GB FoodHub demo auth accounts (run in Supabase Dashboard → SQL Editor)
-- Creates email/password users + profiles with roles.
-- Safe to re-run: skips emails that already exist in auth.users.

create extension if not exists pgcrypto;

do $$
declare
  rec record;
  new_id uuid;
begin
  for rec in
    select *
    from (
      values
        (
          'superadmin@gilgit.gb'::text,
          'GilgitSuperAdmin2026!',
          'Platform Super Admin',
          '+92 345 6789000',
          'super_admin'::public.user_role
        ),
        (
          'admin@gilgit.gb',
          'GilgitAdmin2026!',
          'Platform Admin',
          '+92 345 6789003',
          'admin'::public.user_role
        ),
        (
          'owner@gilgit.gb',
          'GilgitOwner2026!',
          'Demo Restaurant Owner',
          '+92 345 6789001',
          'restaurant_owner'::public.user_role
        ),
        (
          'cashier@gilgit.gb',
          'GilgitCashier2026!',
          'Demo Cashier',
          '+92 345 6789002',
          'cashier'::public.user_role
        )
    ) as t(email, password, full_name, phone, role)
  loop
    select id into new_id from auth.users where email = rec.email limit 1;

    if new_id is null then
      new_id := gen_random_uuid();

      insert into auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        raw_app_meta_data,
        raw_user_meta_data,
        created_at,
        updated_at,
        confirmation_token,
        email_change,
        email_change_token_new,
        recovery_token
      ) values (
        '00000000-0000-0000-0000-000000000000',
        new_id,
        'authenticated',
        'authenticated',
        rec.email,
        crypt(rec.password, gen_salt('bf')),
        now(),
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('full_name', rec.full_name, 'phone', rec.phone, 'role', rec.role::text),
        now(),
        now(),
        '',
        '',
        '',
        ''
      );

      insert into auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      ) values (
        new_id,
        new_id,
        jsonb_build_object('sub', new_id::text, 'email', rec.email, 'email_verified', true),
        'email',
        new_id::text,
        now(),
        now(),
        now()
      );
    else
      update auth.users
      set
        encrypted_password = crypt(rec.password, gen_salt('bf')),
        email_confirmed_at = coalesce(email_confirmed_at, now()),
        raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb)
          || jsonb_build_object('full_name', rec.full_name, 'phone', rec.phone, 'role', rec.role::text),
        updated_at = now()
      where id = new_id;
    end if;

    insert into public.profiles (id, email, full_name, phone, role)
    values (new_id, rec.email, rec.full_name, rec.phone, rec.role)
    on conflict (id) do update set
      email = excluded.email,
      full_name = excluded.full_name,
      phone = excluded.phone,
      role = excluded.role;
  end loop;
end $$;

-- Verify
select email, role, full_name from public.profiles
where email in (
  'superadmin@gilgit.gb',
  'admin@gilgit.gb',
  'owner@gilgit.gb',
  'cashier@gilgit.gb'
)
order by role;
