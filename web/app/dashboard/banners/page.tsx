"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import {
  createPromoBanner,
  deletePromoBanner,
  fetchAllPromoBanners,
  updatePromoBanner,
} from "@/lib/api/banners";
import { isAdminRole } from "@/lib/auth/roles";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { uploadPromoBannerImage } from "@/lib/images";
import type { PromoBanner } from "@/lib/types";
import { ImageIcon, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export default function BannersPage() {
  const { profile, loading: workspaceLoading } = useWorkspace();
  const { push } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [busy, setBusy] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PromoBanner | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaPath, setCtaPath] = useState("/restaurants");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const canManage =
    profile?.role === "restaurant_owner" || isAdminRole(profile?.role);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setBanners(await fetchAllPromoBanners());
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load banners", "error");
    } finally {
      setBusy(false);
    }
  }, [push]);

  useEffect(() => {
    if (workspaceLoading) return;
    if (!canManage) {
      setBusy(false);
      return;
    }
    void load();
  }, [workspaceLoading, canManage, load]);

  function openCreate() {
    setEditing(null);
    setTitle("");
    setSubtitle("");
    setImageUrl("");
    setCtaPath("/restaurants");
    setSortOrder(String(banners.length + 1));
    setIsActive(true);
    setUploadError(null);
    setModalOpen(true);
  }

  function openEdit(banner: PromoBanner) {
    setEditing(banner);
    setTitle(banner.title);
    setSubtitle(banner.subtitle ?? "");
    setImageUrl(banner.image_url);
    setCtaPath(banner.cta_path || "/restaurants");
    setSortOrder(String(banner.sort_order));
    setIsActive(banner.is_active);
    setUploadError(null);
    setModalOpen(true);
  }

  async function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Please select an image file.");
      return;
    }

    setUploading(true);
    setUploadError(null);
    try {
      setImageUrl(await uploadPromoBannerImage(file));
      push("Image uploaded", "success");
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!imageUrl.trim()) {
      setUploadError("Upload a banner image or paste an image URL.");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        subtitle: subtitle.trim() || null,
        image_url: imageUrl.trim(),
        cta_path: ctaPath.trim() || "/restaurants",
        sort_order: Number(sortOrder),
        is_active: isActive,
      };
      if (editing) {
        await updatePromoBanner(editing.id, payload);
        push("Banner updated", "success");
      } else {
        await createPromoBanner(payload);
        push("Banner created", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to save banner", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this promo banner from the mobile home slider?")) return;
    try {
      await deletePromoBanner(id);
      push("Banner deleted", "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to delete banner", "error");
    }
  }

  if (workspaceLoading || busy) {
    return (
      <DashboardShell title="Promo Banners" active="Promo Banners">
        <PageLoading />
      </DashboardShell>
    );
  }

  if (!canManage) {
    return (
      <DashboardShell title="Promo Banners" active="Promo Banners">
        <EmptyState
          icon={ImageIcon}
          title="Owners & admins only"
          description="Restaurant owners and platform admins can manage the mobile home promo slider."
        />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Promo Banners" active="Promo Banners">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black">Home Promo Slider</h2>
          <p className="text-zinc-500">
            Upload banner images and set title/subtitle for each mobile home slide.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} /> Add Banner
        </Button>
      </div>

      {banners.length === 0 ? (
        <EmptyState
          icon={ImageIcon}
          title="No banners yet"
          description="Create your first promo slide for the mobile home screen."
        />
      ) : (
        <section className="card overflow-hidden">
          <ResponsiveTable
            mobile={
              <div className="divide-y divide-brand-line">
                {banners.map((banner) => (
                  <MobileDataCard
                    key={banner.id}
                    title={banner.title}
                    subtitle={banner.subtitle ?? "No subtitle"}
                    rows={[
                      { label: "Sort", value: banner.sort_order },
                      {
                        label: "Status",
                        value: (
                          <span className={banner.is_active ? "text-green-700" : "text-orange-700"}>
                            {banner.is_active ? "Active" : "Hidden"}
                          </span>
                        ),
                      },
                    ]}
                    actions={
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEdit(banner)} className="rounded-full border border-brand-line p-2">
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(banner.id)}
                          className="rounded-full border border-brand-line p-2 text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            }
          >
            <table className="w-full min-w-[860px] text-left">
              <thead className="bg-[#f0f0f2]">
                <tr>
                  {["Preview", "Title", "Sort", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {banners.map((banner) => (
                  <tr key={banner.id} className="border-t border-brand-line">
                    <td className="px-6 py-5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={banner.image_url}
                        alt={banner.title}
                        className="h-14 w-24 rounded-xl object-cover"
                      />
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-bold">{banner.title}</div>
                      <div className="text-sm text-zinc-500">{banner.subtitle ?? "—"}</div>
                    </td>
                    <td className="px-6 py-5">{banner.sort_order}</td>
                    <td className="px-6 py-5">
                      <span className={banner.is_active ? "text-green-700" : "text-orange-700"}>
                        {banner.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEdit(banner)} className="rounded-full border border-brand-line p-2">
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(banner.id)}
                          className="rounded-full border border-brand-line p-2 text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ResponsiveTable>
        </section>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Banner" : "Add Banner"}>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-bold">
            Title
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Subtitle
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </label>
          <div className="grid gap-2 text-sm font-bold">
            Banner Image
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-brand-line p-4">
              {imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={imageUrl} alt="Banner preview" className="h-20 w-36 rounded-2xl object-cover" />
              ) : (
                <div className="flex h-20 w-36 items-center justify-center rounded-2xl bg-[#f0f0f2] text-zinc-400">
                  <ImageIcon size={28} />
                </div>
              )}
              <div className="grid gap-2">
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
                  Upload a wide image for the mobile home slider.
                </p>
                {uploadError ? <p className="text-xs font-normal text-red-600">{uploadError}</p> : null}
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
          <label className="grid gap-2 text-sm font-bold">
            Tap opens path
            <input
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={ctaPath}
              onChange={(e) => setCtaPath(e.target.value)}
              placeholder="/restaurants"
            />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Sort Order
            <input
              type="number"
              className="rounded-full border border-brand-line px-5 py-3 outline-none"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          </label>
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Visible in mobile home slider
          </label>
          <Button type="submit" disabled={submitting || uploading}>
            {submitting ? "Saving..." : editing ? "Save Changes" : "Create Banner"}
          </Button>
        </form>
      </Modal>
    </DashboardShell>
  );
}
