"use client";

import { DashboardShell } from "@/components/dashboard-shell";
import { MenuItemForm } from "@/components/menu-item-form";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { PageLoading } from "@/components/ui/loading";
import { MobileDataCard, ResponsiveTable } from "@/components/ui/responsive-table";
import { SearchInput } from "@/components/ui/search-input";
import {
  createMenuItem,
  deleteMenuItem,
  fetchCategories,
  fetchMenuItems,
  toggleMenuAvailability,
  updateMenuItem,
} from "@/lib/api/menu";
import { formatCurrency } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import type { Category, FoodItem, FoodItemInput } from "@/lib/types";
import { CheckCircle, CircleX, Pencil, Plus, Star, Trash2, Utensils } from "lucide-react";
import { FoodImage } from "@/components/food-image";
import { useCallback, useEffect, useMemo, useState } from "react";

export default function MenuPage() {
  const { loading, restaurant } = useWorkspace();
  const { push } = useToast();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FoodItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      const [menuRows, categoryRows] = await Promise.all([
        fetchMenuItems(restaurant.id),
        fetchCategories(),
      ]);
      setItems(menuRows);
      setCategories(categoryRows);
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load menu", "error");
    } finally {
      setBusy(false);
    }
  }, [restaurant, push]);

  useEffect(() => {
    if (!loading && restaurant) load();
  }, [loading, restaurant, load]);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.categories?.name?.toLowerCase().includes(search.toLowerCase());
      const matchesCategory =
        categoryFilter === "all" || item.category_id === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const stats = useMemo(() => {
    const inStock = items.filter((item) => item.is_available).length;
    const bestSeller = [...items].sort((a, b) => Number(b.is_featured) - Number(a.is_featured))[0];
    return {
      total: items.length,
      inStock,
      outOfStock: items.length - inStock,
      bestSeller: bestSeller?.name ?? "—",
    };
  }, [items]);

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(item: FoodItem) {
    setEditing(item);
    setModalOpen(true);
  }

  async function handleSubmit(input: FoodItemInput) {
    if (!restaurant) return;
    setSubmitting(true);
    try {
      if (editing) {
        await updateMenuItem(editing.id, input);
        push("Dish updated successfully", "success");
      } else {
        await createMenuItem(restaurant.id, input);
        push("Dish created successfully", "success");
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to save dish", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(item: FoodItem) {
    if (!confirm(`Delete ${item.name}?`)) return;
    try {
      await deleteMenuItem(item.id);
      push("Dish deleted", "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to delete dish", "error");
    }
  }

  async function handleToggleStock(item: FoodItem) {
    try {
      await toggleMenuAvailability(item.id, !item.is_available);
      push(`${item.name} marked ${item.is_available ? "out of stock" : "in stock"}`, "success");
      await load();
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to update availability", "error");
    }
  }

  if (loading || busy) {
    return (
      <DashboardShell title="Menu Management" active="Menu Management">
        <PageLoading label="Loading menu..." />
      </DashboardShell>
    );
  }

  if (!restaurant) {
    return (
      <DashboardShell title="Menu Management" active="Menu Management">
        <EmptyState icon={Utensils} title="No restaurant selected" description="Select a branch to manage menu items." />
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Menu Management" active="Menu Management">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black">Manage Dishes</h2>
          <p className="text-zinc-600">Update offerings and availability in real-time.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus size={20} /> Add New Dish
        </Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-4">
        <StatCard icon={Utensils} label="Total Items" value={String(stats.total)} />
        <StatCard icon={CheckCircle} label="In Stock" value={String(stats.inStock)} />
        <StatCard icon={CircleX} label="Out of Stock" value={String(stats.outOfStock)} />
        <StatCard icon={Star} label="Featured Item" value={stats.bestSeller} />
      </div>

      <section className="card mt-8 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 p-4 sm:gap-4 sm:p-6">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search dish name or category..."
            className="w-full min-w-0 sm:min-w-[280px] sm:flex-1"
          />
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-6 py-3 ${categoryFilter === "all" ? "bg-orange-50 text-brand-burnt" : "bg-[#f0f0f2] text-zinc-600"}`}
          >
            All Items
          </button>
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setCategoryFilter(category.id)}
              className={`rounded-full px-6 py-3 ${categoryFilter === category.id ? "bg-orange-50 text-brand-burnt" : "bg-[#f0f0f2] text-zinc-600"}`}
            >
              {category.name}
            </button>
          ))}
        </div>
        <ResponsiveTable
          mobile={
            <div className="divide-y divide-brand-line">
              {filtered.map((item) => (
                <MobileDataCard
                  key={item.id}
                  title={item.name}
                  subtitle={item.categories?.name ?? "—"}
                  rows={[
                    { label: "Price", value: formatCurrency(item.price) },
                    { label: "Prep", value: `${item.prep_minutes} min` },
                    {
                      label: "Status",
                      value: (
                        <button type="button" onClick={() => handleToggleStock(item)} className={item.is_available ? "text-green-700" : "text-zinc-500"}>
                          {item.is_available ? "In Stock" : "Out of Stock"}
                        </button>
                      ),
                    },
                  ]}
                  actions={
                    <div className="flex gap-3 text-brand-burnt">
                      <button type="button" onClick={() => openEdit(item)} aria-label="Edit">
                        <Pencil size={18} />
                      </button>
                      <button type="button" onClick={() => handleDelete(item)} aria-label="Delete">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  }
                />
              ))}
            </div>
          }
        >
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-[#f0f0f2] text-zinc-600">
              <tr>
                {["Dish", "Category", "Price", "Prep", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-7 py-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-t border-brand-line">
                  <td className="px-7 py-5">
                    <div className="flex items-center gap-4">
                      <FoodImage
                        src={item.image_url}
                        width={64}
                        height={64}
                        className="h-16 w-16 rounded-full object-cover"
                      />
                      <div>
                        <div className="font-black">{item.name}</div>
                        <div className="max-w-xs truncate text-zinc-500">{item.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-7 py-5">{item.categories?.name ?? "—"}</td>
                  <td className="px-7 py-5 font-black">{formatCurrency(item.price)}</td>
                  <td className="px-7 py-5">{item.prep_minutes} min</td>
                  <td className="px-7 py-5">
                    <button type="button" onClick={() => handleToggleStock(item)} className={item.is_available ? "text-green-700" : "text-zinc-500"}>
                      {item.is_available ? "In Stock" : "Out of Stock"}
                    </button>
                  </td>
                  <td className="px-7 py-5">
                    <div className="flex gap-3 text-brand-burnt">
                      <button type="button" onClick={() => openEdit(item)} aria-label="Edit">
                        <Pencil size={18} />
                      </button>
                      <button type="button" onClick={() => handleDelete(item)} aria-label="Delete">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ResponsiveTable>
      </section>

      <Modal open={modalOpen} title={editing ? "Edit Dish" : "Add New Dish"} onClose={() => setModalOpen(false)} wide>
        <MenuItemForm
          categories={categories}
          initial={editing}
          submitting={submitting}
          onCancel={() => setModalOpen(false)}
          onSubmit={handleSubmit}
        />
      </Modal>
    </DashboardShell>
  );
}
