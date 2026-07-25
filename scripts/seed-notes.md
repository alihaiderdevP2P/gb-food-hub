# Seed Data Notes

The migration includes deterministic GB FoodHub seed rows for categories, restaurants, dishes, addresses, dashboard metrics, and POS menu examples. In a production Supabase project, create users through Supabase Auth first, then update seeded profile IDs to match real auth user IDs.

## Demo staff accounts

From the repository root, run:

```bash
cd web
npm run setup:demo
```

This creates (or resets) these accounts in your Supabase project:

| Role | Email | Password |
|------|-------|----------|
| Super admin | `superadmin@gilgit.gb` | `GilgitSuperAdmin2026!` |
| Admin | `admin@gilgit.gb` | `GilgitAdmin2026!` |
| Restaurant owner | `owner@gilgit.gb` | `GilgitOwner2026!` |
| Cashier | `cashier@gilgit.gb` | `GilgitCashier2026!` |

Both users are linked to the **Gilgit Branch** restaurant for dashboard and POS access.

Requires `web/.env` with `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

## Promo banners (mobile home slider)

Migration `0005_promo_banners.sql` creates the `promo_banners` table and seeds three default slides.
Admins manage them at `/dashboard/banners` (title, subtitle, image URL, sort order, active).

Apply locally with `supabase db reset` or push with `supabase db push`.

## Web auth routes

| Route | Audience |
|-------|----------|
| `/signup` | Customers (orders via mobile app) |
| `/login` | Restaurant staff, owners, admins |
| `/register` | Restaurant partner registration (role upgrade by admin) |
| `/welcome` | Customer landing after sign-up |
