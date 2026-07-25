# Deployment Guide

## Supabase

1. Create a Supabase project.
2. Apply `supabase/migrations/0001_initial_schema.sql`.
3. Create storage buckets: `food-images`, `restaurant-images`, `user-avatars`, `review-photos`.
4. Deploy Edge Functions:

```bash
supabase functions deploy dispatch-notification
supabase functions deploy payment-hook
supabase functions deploy scheduled-analytics
supabase functions deploy email-workflows
```

## Mobile

1. Configure Firebase Messaging for Android/iOS.
2. Add platform Firebase files.
3. Set production Supabase values in `mobile_app/.env`.
4. Build:

```bash
flutter build appbundle --release
flutter build ipa --release
```

## Web

Deploy `web` to Vercel or any Node host.

```bash
npm ci
npm run build
npm start
```

Set dashboard auth redirect URLs in Supabase Auth settings.

