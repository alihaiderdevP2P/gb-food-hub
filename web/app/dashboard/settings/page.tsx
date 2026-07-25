"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { updateRestaurant } from "@/lib/api/restaurants";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { Settings } from "lucide-react";
import { useEffect, useState } from "react";

export default function SettingsPage() {
  const { loading, restaurant, refresh } = useWorkspace();
  const { push } = useToast();
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [description, setDescription] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [minOrder, setMinOrder] = useState("0");
  const [prepMinutes, setPrepMinutes] = useState("30");
  const [isOpen, setIsOpen] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!restaurant) return;
    setName(restaurant.name);
    setAddress(restaurant.address);
    setPhone(restaurant.phone ?? "");
    setDescription(restaurant.description ?? "");
    setCuisine(restaurant.cuisine);
    setDeliveryFee(String(restaurant.delivery_fee));
    setMinOrder(String(restaurant.min_order_amount));
    setPrepMinutes(String(restaurant.estimated_delivery_minutes));
    setIsOpen(restaurant.is_open);
    setIsFeatured(restaurant.is_featured);
    setImageUrl(restaurant.image_url ?? "");
  }, [restaurant]);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!restaurant) return;
    setSaving(true);
    try {
      await updateRestaurant(restaurant.id, {
        name,
        address,
        phone,
        description,
        cuisine,
        delivery_fee: Number(deliveryFee),
        min_order_amount: Number(minOrder),
        estimated_delivery_minutes: Number(prepMinutes),
        is_open: isOpen,
        is_featured: isFeatured,
        image_url: imageUrl || undefined,
      });
      push("Branch settings saved", "success");
      await refresh();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <DashboardShell title="Restaurant Settings" active="Settings">
        <PageLoading />
      </DashboardShell>
    );
  }

  if (!restaurant) {
    return (
      <DashboardShell title="Restaurant Settings" active="Settings">
        <EmptyState icon={Settings} title="No branch profile" description="You need an assigned restaurant to edit settings." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Restaurant Settings" active="Settings">
      <section className="card max-w-3xl p-8">
        <h2 className="text-2xl font-black">Branch Profile</h2>
        <p className="mt-2 text-zinc-500">Manage restaurant details, delivery rules, and operating status.</p>
        <form className="mt-6 grid gap-5" onSubmit={handleSave}>
          <label className="grid gap-2 text-sm font-bold">
            Branch Name
            <input className="rounded-full border border-brand-line px-6 py-4 outline-none" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Address
            <input className="rounded-full border border-brand-line px-6 py-4 outline-none" value={address} onChange={(e) => setAddress(e.target.value)} required />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Phone
            <input className="rounded-full border border-brand-line px-6 py-4 outline-none" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Cuisine
            <input className="rounded-full border border-brand-line px-6 py-4 outline-none" value={cuisine} onChange={(e) => setCuisine(e.target.value)} />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Description
            <textarea className="min-h-28 rounded-3xl border border-brand-line px-6 py-4 outline-none" value={description} onChange={(e) => setDescription(e.target.value)} />
          </label>
          <div className="grid gap-5 md:grid-cols-3">
            <label className="grid gap-2 text-sm font-bold">
              Delivery Fee (PKR)
              <input type="number" className="rounded-full border border-brand-line px-6 py-4 outline-none" value={deliveryFee} onChange={(e) => setDeliveryFee(e.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-bold">
              Min Order (PKR)
              <input type="number" className="rounded-full border border-brand-line px-6 py-4 outline-none" value={minOrder} onChange={(e) => setMinOrder(e.target.value)} />
            </label>
            <label className="grid gap-2 text-sm font-bold">
              Est. Delivery (mins)
              <input type="number" className="rounded-full border border-brand-line px-6 py-4 outline-none" value={prepMinutes} onChange={(e) => setPrepMinutes(e.target.value)} />
            </label>
          </div>
          <label className="grid gap-2 text-sm font-bold">
            Cover Image URL
            <input className="rounded-full border border-brand-line px-6 py-4 outline-none" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." />
          </label>
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} />
            Restaurant is open for orders
          </label>
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />
            Show in mobile Featured Restaurants
          </label>
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </section>
    </DashboardShell>
  );
}
