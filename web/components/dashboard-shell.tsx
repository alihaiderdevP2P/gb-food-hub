"use client";

import { createClient } from "@/lib/supabase";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import {
  Bell,
  ChartColumn,
  ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MenuSquare,
  Settings,
  Store,
  Tags,
  UtensilsCrossed,
  WalletCards,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/dashboard/orders", label: "Orders", icon: MenuSquare },
  { href: "/dashboard/menu", label: "Menu Management", icon: UtensilsCrossed },
  { href: "/dashboard/categories", label: "Categories", icon: Tags },
  { href: "/dashboard/banners", label: "Promo Banners", icon: ImageIcon },
  { href: "/dashboard/restaurants", label: "Restaurants", icon: Store },
  { href: "/dashboard/revenue", label: "Revenue", icon: WalletCards },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function SidebarNav({
  active,
  isAdminRoute,
  onNavigate,
}: {
  active: string;
  isAdminRoute: boolean;
  onNavigate?: () => void;
}) {
  const items = isAdminRoute
    ? [{ href: "/admin", label: "Platform Admin", icon: Store }, ...nav]
    : nav;

  return (
    <nav className="space-y-2 px-4 sm:space-y-3 sm:px-6">
      {items.map((item) => {
        const Icon = item.icon;
        const selected = item.label === active;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-full px-4 py-3 text-base sm:gap-4 sm:px-5 sm:py-4 sm:text-lg ${
              selected ? "bg-brand-burnt text-white" : "text-brand-cocoa hover:bg-brand-sand"
            }`}
          >
            <Icon size={20} className="shrink-0 sm:hidden" />
            <Icon size={22} className="hidden shrink-0 sm:block" />
            <span className="truncate">{item.label}</span>
          </Link>
        );
      })}
      <Link
        href="/pos"
        onClick={onNavigate}
        className="flex items-center gap-3 rounded-full px-4 py-3 text-base text-brand-cocoa hover:bg-brand-sand sm:gap-4 sm:px-5 sm:py-4 sm:text-lg"
      >
        <Store size={20} className="shrink-0 sm:hidden" />
        <Store size={22} className="hidden shrink-0 sm:block" />
        <span className="truncate">POS Terminal</span>
      </Link>
    </nav>
  );
}

export function DashboardShell({
  title,
  active,
  children,
}: {
  title: string;
  active: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile, restaurant } = useWorkspace();
  const isAdminRoute = pathname.startsWith("/admin");
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <aside className="fixed inset-y-0 left-0 hidden w-[300px] border-r border-brand-line bg-white xl:block">
        <div className="px-9 py-10 text-3xl font-black text-brand-burnt">GB FoodHub</div>
        <SidebarNav active={active} isAdminRoute={isAdminRoute} />
        <div className="absolute bottom-0 left-0 right-0 border-t border-brand-line p-8">
          <div className="font-bold">{profile?.full_name ?? "GB Admin"}</div>
          <div className="text-sm text-zinc-500">{restaurant?.name ?? "No branch selected"}</div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex items-center gap-2 text-sm font-bold text-brand-burnt"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 xl:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative flex h-full w-[min(300px,85vw)] flex-col border-r border-brand-line bg-white shadow-xl">
            <div className="flex items-center justify-between px-6 py-6">
              <div className="text-2xl font-black text-brand-burnt">GB FoodHub</div>
              <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto pb-28">
              <SidebarNav active={active} isAdminRoute={isAdminRoute} onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="border-t border-brand-line p-6">
              <div className="font-bold">{profile?.full_name ?? "GB Admin"}</div>
              <div className="text-sm text-zinc-500">{restaurant?.name ?? "No branch selected"}</div>
              <button
                type="button"
                onClick={handleLogout}
                className="mt-4 flex items-center gap-2 text-sm font-bold text-brand-burnt"
              >
                <LogOut size={16} /> Sign out
              </button>
            </div>
          </aside>
        </div>
      ) : null}

      <main className="xl:pl-[300px]">
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between border-b border-brand-line bg-white px-4 sm:px-6 xl:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-full border border-brand-line xl:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <h1 className="truncate text-base font-black text-brand-burnt sm:text-lg xl:text-xl">{title}</h1>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <Bell size={22} className="text-brand-cocoa" />
            <div className="hidden text-right sm:block">
              <div className="text-sm font-bold">{profile?.full_name}</div>
              <div className="text-xs text-zinc-500">{profile?.role?.replace(/_/g, " ")}</div>
            </div>
            <div className="grid h-9 w-9 place-items-center rounded-full bg-brand-sand text-sm font-black text-brand-burnt">
              {profile?.full_name?.slice(0, 1) ?? "G"}
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-6 xl:p-10">{children}</div>
      </main>
    </div>
  );
}
