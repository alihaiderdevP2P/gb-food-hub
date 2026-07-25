"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import {
  createRestaurant,
  deleteRestaurant,
  fetchAllRestaurants,
  updateRestaurant,
} from "@/lib/api/restaurants";
import { isAdminRole } from "@/lib/auth/roles";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { uploadRestaurantImage } from "@/lib/images";
import type { Restaurant } from "@/lib/types";
import { ImageIcon, ImagePlus, Pencil, Plus, Star, Store, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export default function RestaurantsAdminPage() {
  const { profile, loading: workspaceLoading } = useWorkspace();
  const { push } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [busy, setBusy] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Restaurant | null>(null);
  const [name, setName] = useState("");
  const [cuisine, setCuisine] = useState("Traditional GB");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Gilgit");
  const [phone, setPhone] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [deliveryFee, setDeliveryFee] = useState("150");
  const [minOrder, setMinOrder] = useState("500");
  const [etaMinutes, setEtaMinutes] = useState("35");
  const [isApproved, setIsApproved] = useState(true);
  const [isOpen, setIsOpen] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const isAdmin = isAdminRole(profile?.role);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setRestaurants(await fetchAllRestaurants());
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load restaurants", "error");
    } finally {
      setBusy(false);
    }
  }, [push]);

  useEffect(() => {
    if (workspaceLoading) return;
    if (!isAdmin) {
      setBusy(false);
      return;
    }
    void load();
  }, [workspaceLoading, isAdmin, load]);

  function resetForm() {
    setName("");
    setCuisine("Traditional GB");
    setDescription("");
    setAddress("");
    setCity("Gilgit");
    setPhone("");
    setImageUrl("");
    setDeliveryFee("150");
    setMinOrder("500");
    setEtaMinutes("35");
    setIsApproved(true);
    setIsOpen(true);
    setIsFeatured(false);
    setUploadError(null);
    setDragOver(false);
  }

  function openCreate() {
    setEditing(null);
    resetForm();
    setModalOpen(true);
  }

  function openEdit(restaurant: Restaurant) {
    setEditing(restaurant);
    setName(restaurant.name);
    setCuisine(restaurant.cuisine || "Traditional GB");
    setDescription(restaurant.description ?? "");
    setAddress(restaurant.address);
    setCity(restaurant.city || "Gilgit");
    setPhone(restaurant.phone ?? "");
    setImageUrl(restaurant.image_url ?? "");
    setDeliveryFee(String(restaurant.delivery_fee ?? 150));
    setMinOrder(String(restaurant.min_order_amount ?? 500));
    setEtaMinutes(String(restaurant.estimated_delivery_minutes ?? 35));
    setIsApproved(restaurant.is_approved);
    setIsOpen(restaurant.is_open);
    setIsFeatured(restaurant.is_featured);
    setUploadError(null);
    setModalOpen(true);
  }

  async function uploadFile(file: File) {
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file (JPG, PNG, WebP).");
      return;
    }
    setUploading(true);
    setUploadError(null);
    try {
      setImageUrl(await uploadRestaurantImage(file));
      push("Image uploaded", "success");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
    }
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) await uploadFile(file);
    event.target.value = "";
  }

  async function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) await uploadFile(file);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!profile?.id) {
      push("Not signed in", "error");
      return;
    }
    if (!name.trim() || !address.trim()) {
      push("Name and address are required", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        cuisine: cuisine.trim() || "Traditional GB",
        description: description.trim() || undefined,
        address: address.trim(),
        city: city.trim() || "Gilgit",
        phone: phone.trim() || undefined,
        image_url: imageUrl.trim() || null,
        delivery_fee: Number(deliveryFee) || 0,
        min_order_amount: Number(minOrder) || 0,
        estimated_delivery_minutes: Number(etaMinutes) || 30,
        is_approved: isApproved,
        is_open: isOpen,
        is_featured: isFeatured,
      };

      if (editing) {
        await updateRestaurant(editing.id, payload);
        push("Restaurant updated", "success");
      } else {
        await createRestaurant({ ...payload, owner_id: profile.id });
        push("Restaurant created", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to save restaurant", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleFeatured(restaurant: Restaurant) {
    setActingId(restaurant.id);
    try {
      await updateRestaurant(restaurant.id, { is_featured: !restaurant.is_featured });
      push("Restaurant updated", "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to update restaurant", "error");
    } finally {
      setActingId(null);
    }
  }

  async function handleDelete(restaurant: Restaurant) {
    if (
      !confirm(
        `Delete "${restaurant.name}"? This cannot be undone if the restaurant has no linked orders.`
      )
    ) {
      return;
    }
    setActingId(restaurant.id);
    try {
      await deleteRestaurant(restaurant.id);
      push("Restaurant deleted", "success");
      await load();
    } catch (err) {
      push(
        err instanceof Error
          ? err.message
          : "Failed to delete restaurant (it may have existing orders)",
        "error"
      );
    } finally {
      setActingId(null);
    }
  }

  if (workspaceLoading || busy) {
    return (
      <DashboardShell title="Restaurants" active="Restaurants">
        <PageLoading />
      </DashboardShell>
    );
  }

  if (!isAdmin) {
    return (
      <DashboardShell title="Restaurants" active="Restaurants">
        <EmptyState
          icon={Store}
          title="Admin only"
          description="Only platform admins and super admins can manage restaurants."
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Restaurants" active="Restaurants">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black">Restaurants</h2>
          <p className="text-zinc-500">
            Create, edit, and delete restaurants. Upload an image (drag &amp; drop) or paste a URL.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} /> Add Restaurant
        </Button>
      </div>

      {restaurants.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No restaurants yet"
          description="Add your first restaurant for the mobile app."
          action={
            <Button onClick={openCreate}>
              <Plus size={18} /> Add Restaurant
            </Button>
          }
        />
      ) : (
        <section className="card overflow-hidden">
          <ResponsiveTable
            mobile={
              <div className="divide-y divide-brand-line">
                {restaurants.map((restaurant) => (
                  <MobileDataCard
                    key={restaurant.id}
                    title={restaurant.name}
                    subtitle={restaurant.city}
                    rows={[
                      { label: "Approved", value: restaurant.is_approved ? "Yes" : "No" },
                      { label: "Open", value: restaurant.is_open ? "Yes" : "No" },
                      { label: "Featured", value: restaurant.is_featured ? "Yes" : "No" },
                    ]}
                    actions={
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEdit(restaurant)}>
                          <Pencil size={16} /> Edit
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => toggleFeatured(restaurant)}
                          disabled={actingId === restaurant.id}
                        >
                          <Star size={16} /> {restaurant.is_featured ? "Unfeature" : "Feature"}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleDelete(restaurant)}
                          disabled={actingId === restaurant.id}
                        >
                          <Trash2 size={16} /> Delete
                        </Button>
                      </div>
                    }
                  />
                ))}
              </div>
            }
          >
            <table className="w-full min-w-[900px] text-left">
              <thead className="bg-[#f0f0f2]">
                <tr>
                  {["Restaurant", "City", "Approved", "Open", "Featured", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {restaurants.map((restaurant) => (
                  <tr key={restaurant.id} className="border-t border-brand-line">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        {restaurant.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={restaurant.image_url}
                            alt=""
                            className="h-12 w-12 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#f0f0f2] text-zinc-400">
                            <Store size={20} />
                          </div>
                        )}
                        <div>
                          <p className="font-bold">{restaurant.name}</p>
                          <p className="text-sm text-zinc-500">{restaurant.cuisine}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">{restaurant.city}</td>
                    <td className="px-6 py-5">{restaurant.is_approved ? "Yes" : "No"}</td>
                    <td className="px-6 py-5">{restaurant.is_open ? "Yes" : "No"}</td>
                    <td className="px-6 py-5">{restaurant.is_featured ? "Yes" : "No"}</td>
                    <td className="px-6 py-5">
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="secondary" onClick={() => openEdit(restaurant)}>
                          <Pencil size={16} /> Edit
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => toggleFeatured(restaurant)}
                          disabled={actingId === restaurant.id}
                        >
                          <Star size={16} /> {restaurant.is_featured ? "Unfeature" : "Feature"}
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleDelete(restaurant)}
                          disabled={actingId === restaurant.id}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResponsiveTable>
        </section>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Restaurant" : "Add Restaurant"}
      >
        <form className="grid max-h-[70vh] gap-4 overflow-y-auto pr-1" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-bold">
            Name
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Cuisine
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={cuisine}
              onChange={(e) => setCuisine(e.target.value)}
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Description
            <textarea
              className="min-h-20 rounded-2xl border border-brand-line px-5 py-3 outline-none"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold">
              Address
              <input
                className="rounded-full border border-brand-line px-5 py-3 outline-none"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
            </label>
            <label className="grid gap-2 text-sm font-bold">
              City
              <input
                className="rounded-full border border-brand-line px-5 py-3 outline-none"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                required
              />
            </label>
          </div>
          <label className="grid gap-2 text-sm font-bold">
            Phone
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+92 300 1234567"
            />
          </label>

          <div className="grid gap-2 text-sm font-bold">
            Restaurant Image
            <div
              className={`rounded-2xl border-2 border-dashed p-4 transition ${
                dragOver ? "border-brand-orange bg-orange-50" : "border-brand-line"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
            >
              <div className="flex flex-wrap items-center gap-4">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt="Restaurant preview"
                    className="h-24 w-24 rounded-2xl object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[#f0f0f2] text-zinc-400">
                    <ImageIcon size={28} />
                  </div>
                )}
                <div className="grid flex-1 gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageChange}
                    disabled={uploading || submitting}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={uploading || submitting}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <ImagePlus size={18} />
                    {uploading ? "Uploading..." : imageUrl ? "Change Image" : "Upload Image"}
                  </Button>
                  <p className="text-xs font-normal text-zinc-500">
                    Drag &amp; drop an image here, or click Upload. No link required.
                  </p>
                  {uploadError ? (
                    <p className="text-xs font-normal text-red-600">{uploadError}</p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <label className="grid gap-2 text-sm font-bold">
            Or paste Image URL
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={imageUrl}
              onChange={(e) => {
                setImageUrl(e.target.value);
                setUploadError(null);
              }}
              placeholder="https://..."
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="grid gap-2 text-sm font-bold">
              Delivery fee (Rs)
              <input
                type="number"
                min={0}
                className="rounded-full border border-brand-line px-5 py-3 outline-none"
                value={deliveryFee}
                onChange={(e) => setDeliveryFee(e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-sm font-bold">
              Min order (Rs)
              <input
                type="number"
                min={0}
                className="rounded-full border border-brand-line px-5 py-3 outline-none"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
              />
            </label>
            <label className="grid gap-2 text-sm font-bold">
              ETA (min)
              <input
                type="number"
                min={5}
                className="rounded-full border border-brand-line px-5 py-3 outline-none"
                value={etaMinutes}
                onChange={(e) => setEtaMinutes(e.target.value)}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-3 text-sm font-bold">
              <input
                type="checkbox"
                checked={isApproved}
                onChange={(e) => setIsApproved(e.target.checked)}
              />
              Approved
            </label>
            <label className="flex items-center gap-3 text-sm font-bold">
              <input type="checkbox" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} />
              Open
            </label>
            <label className="flex items-center gap-3 text-sm font-bold">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              Featured on mobile
            </label>
          </div>

          <Button type="submit" disabled={submitting || uploading}>
            {submitting ? "Saving..." : editing ? "Save Changes" : "Create Restaurant"}
          </Button>
        </form>
      </Modal>
    </DashboardShell>
  );
}
