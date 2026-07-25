/**
 * Creates demo restaurant owner + cashier accounts in Supabase.
 *
 * Usage (from repo root):
 *   node scripts/setup-demo-owner.mjs
 *
 * Requires web/.env with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */

import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const require = createRequire(resolve(__dirname, "../web/package.json"));
const { createClient } = require("@supabase/supabase-js");

function loadEnv(filePath) {
  const env = {};
  try {
    const content = readFileSync(filePath, "utf8");
    for (const line of content.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const idx = trimmed.indexOf("=");
      if (idx === -1) continue;
      env[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
    }
  } catch {
    // ignore missing file
  }
  return env;
}

const env = {
  ...loadEnv(resolve(__dirname, "../web/.env.local")),
  ...loadEnv(resolve(__dirname, "../web/.env")),
  ...process.env,
};

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in web/.env");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_USERS = [
  {
    email: "superadmin@gilgit.gb",
    password: "GilgitSuperAdmin2026!",
    fullName: "Platform Super Admin",
    phone: "+92 345 6789000",
    role: "super_admin",
  },
  {
    email: "admin@gilgit.gb",
    password: "GilgitAdmin2026!",
    fullName: "Platform Admin",
    phone: "+92 345 6789003",
    role: "admin",
  },
  {
    email: "owner@gilgit.gb",
    password: "GilgitOwner2026!",
    fullName: "Demo Restaurant Owner",
    phone: "+92 345 6789001",
    role: "restaurant_owner",
  },
  {
    email: "cashier@gilgit.gb",
    password: "GilgitCashier2026!",
    fullName: "Demo Cashier",
    phone: "+92 345 6789002",
    role: "cashier",
  },
];

async function findUserByEmail(email) {
  let page = 1;
  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const match = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (match) return match;
    if (data.users.length < 200) break;
    page += 1;
  }
  return null;
}

async function ensureDemoUser(demo) {
  let userId;
  const existing = await findUserByEmail(demo.email);

  if (existing) {
    userId = existing.id;
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      password: demo.password,
      email_confirm: true,
      user_metadata: { full_name: demo.fullName, phone: demo.phone },
    });
    if (error) throw error;
    console.log(`Updated existing user: ${demo.email}`);
  } else {
    const { data, error } = await supabase.auth.admin.createUser({
      email: demo.email,
      password: demo.password,
      email_confirm: true,
      user_metadata: { full_name: demo.fullName, phone: demo.phone },
    });
    if (error) throw error;
    userId = data.user.id;
    console.log(`Created user: ${demo.email}`);
  }

  await new Promise((resolve) => setTimeout(resolve, 500));

  const { error: profileError } = await supabase.from("profiles").upsert(
    {
      id: userId,
      role: demo.role,
      full_name: demo.fullName,
      phone: demo.phone,
      email: demo.email,
    },
    { onConflict: "id" }
  );

  if (profileError) {
    if (profileError.message.includes("schema cache") || profileError.code === "PGRST205") {
      throw new Error(
        "The profiles table is missing. Apply supabase/migrations/*.sql in Supabase Dashboard → SQL Editor first, then re-run npm run setup:demo"
      );
    }
    throw profileError;
  }

  return userId;
}

async function ensureGilgitBranch(ownerId) {
  const { data: existing } = await supabase
    .from("restaurants")
    .select("id, owner_id")
    .eq("slug", "gilgit-branch")
    .maybeSingle();

  let restaurantId = existing?.id;

  if (restaurantId) {
    if (existing.owner_id !== ownerId) {
      const { error } = await supabase
        .from("restaurants")
        .update({ owner_id: ownerId, is_approved: true, is_open: true })
        .eq("id", restaurantId);
      if (error) throw error;
      console.log("Linked Gilgit Branch to demo owner");
    }
  } else {
    const { data, error } = await supabase
      .from("restaurants")
      .insert({
        owner_id: ownerId,
        name: "Gilgit Branch",
        slug: "gilgit-branch",
        description: "Flagship GB FoodHub branch serving authentic Gilgit Baltistan cuisine.",
        cuisine: "Traditional GB",
        address: "Main Airport Road, Gilgit",
        city: "Gilgit",
        phone: "+92 345 6789123",
        is_approved: true,
        is_open: true,
        delivery_fee: 150,
        min_order_amount: 500,
        estimated_delivery_minutes: 35,
        rating: 4.8,
      })
      .select("id")
      .single();
    if (error) throw error;
    restaurantId = data.id;
    console.log("Created Gilgit Branch restaurant");
  }

  const staffRoles = new Set(["restaurant_owner", "cashier", "restaurant_staff"]);
  for (const demo of DEMO_USERS) {
    if (!staffRoles.has(demo.role)) continue;
    const user = await findUserByEmail(demo.email);
    if (!user) continue;
    await supabase.from("restaurant_staff").upsert(
      {
        restaurant_id: restaurantId,
        profile_id: user.id,
        role: demo.role === "restaurant_owner" ? "restaurant_owner" : demo.role,
      },
      { onConflict: "restaurant_id,profile_id" }
    );
  }

  return restaurantId;
}

async function main() {
  console.log("Setting up GB FoodHub demo accounts...\n");

  for (const demo of DEMO_USERS) {
    await ensureDemoUser(demo);
  }

  const owner = DEMO_USERS.find((u) => u.role === "restaurant_owner");
  const ownerUser = owner ? await findUserByEmail(owner.email) : null;
  if (ownerUser) {
    await ensureGilgitBranch(ownerUser.id);
  }

  console.log("\nDemo accounts ready:\n");
  for (const demo of DEMO_USERS) {
    console.log(`  ${demo.role.padEnd(18)} ${demo.email} / ${demo.password}`);
  }
  console.log("\nStaff login: http://localhost:3000/login");
  console.log("Admin:       http://localhost:3000/admin");
  console.log("POS:         http://localhost:3000/pos");
  console.log("Customer:    http://localhost:3000/signup");
}

main().catch((err) => {
  console.error("Setup failed:", err.message ?? err);
  process.exit(1);
});
