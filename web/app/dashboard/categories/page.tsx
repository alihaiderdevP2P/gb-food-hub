"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import {
  createCategory,
  deleteCategory,
  fetchAllCategories,
  updateCategory,
} from "@/lib/api/menu";
import { useToast } from "@/lib/hooks/use-toast";
import type { Category } from "@/lib/types";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

const iconOptions = [
  { value: "utensils", label: "Traditional" },
  { value: "burger", label: "Fast Food" },
  { value: "ice-cream", label: "Desserts" },
  { value: "cup", label: "Beverages" },
  { value: "bread", label: "Bakery" },
];

export default function CategoriesPage() {
  const { push } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("utensils");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setCategories(await fetchAllCategories());
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load categories", "error");
    } finally {
      setBusy(false);
    }
  }, [push]);

  useEffect(() => {
    load();
  }, [load]);

  function openCreate() {
    setEditing(null);
    setName("");
    setIcon("utensils");
    setSortOrder(String(categories.length + 1));
    setIsActive(true);
    setModalOpen(true);
  }

  function openEdit(category: Category) {
    setEditing(category);
    setName(category.name);
    setIcon(category.icon ?? "utensils");
    setSortOrder(String(category.sort_order));
    setIsActive(category.is_active);
    setModalOpen(true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        icon,
        sort_order: Number(sortOrder),
        is_active: isActive,
      };
      if (editing) {
        await updateCategory(editing.id, payload);
        push("Category updated", "success");
      } else {
        await createCategory(payload);
        push("Category created", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to save category", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this category? Dishes will keep their records but lose the category link.")) return;
    try {
      await deleteCategory(id);
      push("Category deleted", "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to delete category", "error");
    }
  }

  if (busy) {
    return (
      <DashboardShell title="Categories" active="Categories">
        <PageLoading />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Categories" active="Categories">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black">Explore Categories</h2>
          <p className="text-zinc-500">Manage categories shown in the mobile app and POS filters.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={18} /> Add Category
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories yet" description="Create your first category for the mobile app." />
      ) : (
        <section className="card overflow-hidden">
          <ResponsiveTable
            mobile={
              <div className="divide-y divide-brand-line">
                {categories.map((category) => (
                  <MobileDataCard
                    key={category.id}
                    title={category.name}
                    subtitle={category.icon ?? "No icon"}
                    rows={[
                      { label: "Sort", value: category.sort_order },
                      {
                        label: "Status",
                        value: (
                          <span className={category.is_active ? "text-green-700" : "text-orange-700"}>
                            {category.is_active ? "Active" : "Hidden"}
                          </span>
                        ),
                      },
                    ]}
                    actions={
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEdit(category)} className="rounded-full border border-brand-line p-2">
                          <Pencil size={16} />
                        </button>
                        <button type="button" onClick={() => handleDelete(category.id)} className="rounded-full border border-brand-line p-2 text-red-600">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    }
                  />
                ))}
              </div>
            }
          >
            <table className="w-full min-w-[700px] text-left">
              <thead className="bg-[#f0f0f2]">
                <tr>
                  {["Name", "Icon", "Sort", "Status", "Actions"].map((h) => (
                    <th key={h} className="px-6 py-4">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id} className="border-t border-brand-line">
                    <td className="px-6 py-5 font-bold">{category.name}</td>
                    <td className="px-6 py-5">{category.icon ?? "—"}</td>
                    <td className="px-6 py-5">{category.sort_order}</td>
                    <td className="px-6 py-5">
                      <span className={category.is_active ? "text-green-700" : "text-orange-700"}>
                        {category.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex gap-2">
                        <button type="button" onClick={() => openEdit(category)} className="rounded-full border border-brand-line p-2">
                          <Pencil size={16} />
                        </button>
                        <button type="button" onClick={() => handleDelete(category.id)} className="rounded-full border border-brand-line p-2 text-red-600">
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Category" : "Add Category"}>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <label className="grid gap-2 text-sm font-bold">
            Name
            <input className="rounded-full border border-brand-line px-5 py-3 outline-none" value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Icon
            <select className="rounded-full border border-brand-line px-5 py-3 outline-none" value={icon} onChange={(e) => setIcon(e.target.value)}>
              {iconOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-bold">
            Sort Order
            <input type="number" className="rounded-full border border-brand-line px-5 py-3 outline-none" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
          </label>
          <label className="flex items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Visible in mobile app
          </label>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Saving..." : editing ? "Save Changes" : "Create Category"}
          </Button>
        </form>
      </Modal>
    </DashboardShell>
  );
}
