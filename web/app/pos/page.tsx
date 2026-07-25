"use client";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PageLoading } from "@/components/ui/loading";
import { SearchInput } from "@/components/ui/search-input";
import { fetchCategories, fetchMenuItems } from "@/lib/api/menu";
import { createPosInvoice, fetchRecentPosInvoices } from "@/lib/api/pos";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { useToast } from "@/lib/hooks/use-toast";
import { useWorkspace } from "@/lib/hooks/use-workspace";
import { createHeldOrder, loadHeldOrders, saveHeldOrders, type HeldOrder } from "@/lib/pos/hold-orders";
import type { CartLine, Category, FoodItem, PaymentMethod, PosInvoice } from "@/lib/types";
import { Clock, Minus, Plus, Search, ShoppingBag, Utensils } from "lucide-react";
import { FoodImage } from "@/components/food-image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

export default function PosPage() {
  const { loading, profile, restaurant } = useWorkspace();
  const { push } = useToast();
  const [items, setItems] = useState<FoodItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [recentInvoices, setRecentInvoices] = useState<PosInvoice[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tableLabel, setTableLabel] = useState("Table #04");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [busy, setBusy] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);
  const [showHeld, setShowHeld] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<PosInvoice | null>(null);

  const load = useCallback(async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      const [menuRows, categoryRows, invoiceRows] = await Promise.all([
        fetchMenuItems(restaurant.id),
        fetchCategories(),
        fetchRecentPosInvoices(restaurant.id, 8),
      ]);
      setItems(menuRows.filter((item) => item.is_available));
      setCategories(categoryRows);
      setRecentInvoices(invoiceRows);
      setHeldOrders(loadHeldOrders(restaurant.id));
    } catch (err) {
      push(err instanceof Error ? err.message : "Failed to load POS menu", "error");
    } finally {
      setBusy(false);
    }
  }, [restaurant, push]);

  useEffect(() => {
    if (!loading && restaurant) load();
  }, [loading, restaurant, load]);

  function clearCart() {
    setCart([]);
  }

  const handleCheckout = useCallback(async () => {
    if (!restaurant || !profile || cart.length === 0) return;
    setCheckingOut(true);
    try {
      const invoice = await createPosInvoice({
        restaurantId: restaurant.id,
        cashierId: profile.id,
        tableLabel,
        lines: cart,
        paymentMethod,
      });
      setLastInvoice(invoice);
      setRecentInvoices((current) => [invoice, ...current].slice(0, 8));
      push(`Invoice ${invoice.invoice_number} created — ${formatCurrency(invoice.total_amount)}`, "success");
      clearCart();
    } catch (err) {
      push(err instanceof Error ? err.message : "Checkout failed", "error");
    } finally {
      setCheckingOut(false);
    }
  }, [restaurant, profile, cart, tableLabel, paymentMethod, push]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "F2" && cart.length > 0 && !checkingOut) {
        event.preventDefault();
        void handleCheckout();
      }
      if (event.key === "Escape") {
        setShowHeld(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cart.length, checkingOut, handleCheckout]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = categoryFilter === "all" || item.category_id === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [items, search, categoryFilter]);

  const subtotal = cart.reduce((sum, line) => sum + line.foodItem.price * line.quantity, 0);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + tax;

  function addToCart(item: FoodItem) {
    setCart((current) => {
      const existing = current.find((line) => line.foodItem.id === item.id);
      if (existing) {
        return current.map((line) =>
          line.foodItem.id === item.id ? { ...line, quantity: line.quantity + 1 } : line
        );
      }
      return [...current, { foodItem: item, quantity: 1 }];
    });
  }

  function updateQuantity(itemId: string, delta: number) {
    setCart((current) =>
      current
        .map((line) =>
          line.foodItem.id === itemId ? { ...line, quantity: line.quantity + delta } : line
        )
        .filter((line) => line.quantity > 0)
    );
  }

  function persistHeldOrders(next: HeldOrder[]) {
    if (!restaurant) return;
    setHeldOrders(next);
    saveHeldOrders(restaurant.id, next);
  }

  function handleHoldOrder() {
    if (!restaurant || cart.length === 0) return;
    const held = createHeldOrder({ tableLabel, cart, paymentMethod });
    persistHeldOrders([held, ...heldOrders].slice(0, 12));
    push(`Order held — ${held.label}`, "success");
    clearCart();
  }

  function restoreHeldOrder(order: HeldOrder) {
    setCart(order.cart);
    setTableLabel(order.tableLabel);
    setPaymentMethod(order.paymentMethod as PaymentMethod);
    persistHeldOrders(heldOrders.filter((item) => item.id !== order.id));
    setShowHeld(false);
    push("Held order restored", "success");
  }

  function deleteHeldOrder(orderId: string) {
    persistHeldOrders(heldOrders.filter((item) => item.id !== orderId));
  }

  function handlePrint(invoice?: PosInvoice | null) {
    setLastInvoice(invoice ?? lastInvoice);
    window.print();
  }

  if (loading || busy) {
    return (
      <main className="min-h-screen bg-[#f7f8fa]">
        <PageLoading label="Loading POS terminal..." />
      </main>
    );
  }

  if (!restaurant || !profile) {
    return (
      <main className="min-h-screen bg-[#f7f8fa] p-8">
        <EmptyState
          icon={Utensils}
          title="POS unavailable"
          description="Sign in with a restaurant workspace to use the billing terminal."
          action={
            <Link href="/login" className="rounded-full bg-brand-burnt px-6 py-3 font-bold text-white">
              Sign in
            </Link>
          }
        />
      </main>
    );
  }

  const printInvoice = lastInvoice;
  type InvoiceLine = { id: string; name: string; price: number; quantity: number };
  const printLines = (printInvoice?.payload?.items as InvoiceLine[] | undefined) ?? [];

  return (
    <main className="min-h-screen bg-[#f7f8fa]">
      <div className="hidden print:block print:p-8">
        <h1 className="text-2xl font-black">{restaurant.name}</h1>
        <p className="text-sm text-zinc-600">GB FoodHub POS Receipt</p>
        {printInvoice ? (
          <>
            <p className="mt-4 font-bold">{printInvoice.invoice_number}</p>
            <p className="text-sm">{printInvoice.table_label ?? "Walk-in"}</p>
            <p className="text-sm text-zinc-500">{formatDateTime(printInvoice.created_at)}</p>
            <div className="my-4 border-t border-dashed" />
            {printLines.map((line) => (
              <div key={`${line.id}-${line.quantity}`} className="flex justify-between py-1 text-sm">
                <span>
                  {line.name} x{line.quantity}
                </span>
                <span>{formatCurrency(line.price * line.quantity)}</span>
              </div>
            ))}
            <div className="my-4 border-t border-dashed" />
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span>{formatCurrency(printInvoice.total_amount)}</span>
            </div>
            <p className="mt-2 text-sm capitalize">Paid via {printInvoice.payment_method.replace(/_/g, " ")}</p>
          </>
        ) : (
          <>
            <p className="mt-4 font-bold">{tableLabel}</p>
            {cart.map((line) => (
              <div key={line.foodItem.id} className="flex justify-between py-1 text-sm">
                <span>
                  {line.foodItem.name} x{line.quantity}
                </span>
                <span>{formatCurrency(line.foodItem.price * line.quantity)}</span>
              </div>
            ))}
            <div className="my-4 border-t border-dashed" />
            <div className="flex justify-between font-bold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </>
        )}
      </div>

      <header className="flex h-[68px] items-center justify-between border-b border-brand-line bg-white px-8 print:hidden">
        <div className="flex items-center gap-7">
          <Utensils className="text-brand-burnt" />
          <h1 className="text-2xl font-black text-brand-burnt">GB FoodHub POS</h1>
          <Link href="/dashboard" className="text-sm font-bold text-brand-burnt">
            Back to Dashboard
          </Link>
        </div>
        <div className="hidden w-[360px] md:block">
          <SearchInput value={search} onChange={setSearch} placeholder="Search menu items..." />
        </div>
        <div className="flex items-center gap-4 text-right">
          {heldOrders.length > 0 ? (
            <button
              type="button"
              onClick={() => setShowHeld((value) => !value)}
              className="rounded-full border border-brand-line px-4 py-2 text-sm font-bold text-brand-burnt"
            >
              {heldOrders.length} Held
            </button>
          ) : null}
          <div>
            <div>{restaurant.name}</div>
            <div className="text-sm text-zinc-500">Cashier: {profile.full_name}</div>
          </div>
        </div>
      </header>

      {showHeld ? (
        <div className="border-b border-brand-line bg-white px-8 py-4 print:hidden">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-black text-brand-burnt">Held Orders</h2>
            <button type="button" className="text-sm text-zinc-500" onClick={() => setShowHeld(false)}>
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            {heldOrders.map((order) => (
              <div key={order.id} className="rounded-2xl border border-brand-line p-4">
                <div className="font-bold">{order.label}</div>
                <div className="text-sm text-zinc-500">
                  {order.tableLabel} · {order.cart.length} items
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => restoreHeldOrder(order)}
                    className="rounded-full bg-brand-burnt px-4 py-2 text-sm font-bold text-white"
                  >
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteHeldOrder(order.id)}
                    className="rounded-full border border-brand-line px-4 py-2 text-sm font-bold text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="grid min-h-[calc(100vh-68px)] grid-cols-1 lg:grid-cols-[1fr_385px] print:hidden">
        <section className="p-6">
          <div className="mb-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setCategoryFilter("all")}
              className={`rounded-full px-7 py-3 ${categoryFilter === "all" ? "bg-brand-burnt text-white" : "border border-brand-line bg-white"}`}
            >
              All Items
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryFilter(category.id)}
                className={`rounded-full px-7 py-3 ${categoryFilter === category.id ? "bg-brand-burnt text-white" : "border border-brand-line bg-white"}`}
              >
                {category.name}
              </button>
            ))}
          </div>
          <div className="mb-4 md:hidden">
            <div className="flex items-center gap-3 rounded-full bg-[#f0f0f2] px-5 py-3">
              <Search size={18} className="text-brand-burnt" />
              <input
                className="w-full bg-transparent outline-none"
                placeholder="Search menu..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5 xl:grid-cols-4">
            {filteredItems.map((item) => (
              <article key={item.id} className="card overflow-hidden">
                <div className="relative h-40">
                  <FoodImage src={item.image_url} alt="" fill className="object-cover" />
                  {item.is_featured ? (
                    <span className="absolute right-4 top-3 rounded-full bg-white px-3 py-1 text-xs font-black text-brand-burnt">
                      FEATURED
                    </span>
                  ) : null}
                </div>
                <div className="p-4">
                  <h2 className="text-lg font-bold">{item.name}</h2>
                  <div className="mt-4 flex items-center justify-between">
                    <div className="font-black text-brand-burnt">{formatCurrency(item.price)}</div>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      className="grid h-9 w-9 place-items-center rounded-full bg-[#f0f0f2] text-brand-burnt"
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {recentInvoices.length > 0 ? (
            <section className="card mt-8 p-6">
              <div className="mb-4 flex items-center gap-2">
                <Clock size={18} className="text-brand-burnt" />
                <h2 className="text-lg font-black">Recent Invoices</h2>
              </div>
              <div className="space-y-3">
                {recentInvoices.map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between border-t border-brand-line pt-3 first:border-0 first:pt-0">
                    <div>
                      <div className="font-bold">{invoice.invoice_number}</div>
                      <div className="text-sm text-zinc-500">
                        {invoice.table_label ?? "Walk-in"} · {formatDateTime(invoice.created_at)}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-black text-brand-burnt">{formatCurrency(invoice.total_amount)}</span>
                      <button
                        type="button"
                        onClick={() => handlePrint(invoice)}
                        className="text-sm font-bold text-brand-burnt"
                      >
                        Print
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </section>

        <aside className="border-l border-brand-line bg-white">
          <div className="flex items-center justify-between border-b border-brand-line p-6">
            <div>
              <h2 className="text-xl font-black">Current Order</h2>
              <input
                className="mt-2 rounded-full border border-brand-line px-4 py-2 text-sm outline-none"
                value={tableLabel}
                onChange={(e) => setTableLabel(e.target.value)}
              />
            </div>
            <button type="button" className="text-red-600" onClick={clearCart}>
              Clear All
            </button>
          </div>

          {cart.length === 0 ? (
            <div className="grid h-[45vh] place-items-center text-center text-zinc-400">
              <div>
                <ShoppingBag className="mx-auto mb-4" size={56} />
                <p>Your cart is empty</p>
                <p className="text-sm">Select items from the menu to start billing</p>
              </div>
            </div>
          ) : (
            <div className="max-h-[45vh] space-y-4 overflow-y-auto p-6">
              {cart.map((line) => (
                <div key={line.foodItem.id} className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold">{line.foodItem.name}</div>
                    <div className="text-sm text-zinc-500">{formatCurrency(line.foodItem.price)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(line.foodItem.id, -1)}
                      className="grid h-8 w-8 place-items-center rounded-full bg-[#f0f0f2]"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="w-6 text-center font-bold">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(line.foodItem.id, 1)}
                      className="grid h-8 w-8 place-items-center rounded-full bg-[#f0f0f2]"
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-brand-line p-6">
            <label className="mb-4 grid gap-2 text-sm font-bold">
              Payment Method
              <select
                className="rounded-full border border-brand-line px-4 py-3 outline-none"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                <option value="cod">Cash</option>
                <option value="card">Card</option>
                <option value="jazzcash">JazzCash (mobile wallet)</option>
                <option value="easypaisa">EasyPaisa (mobile wallet)</option>
              </select>
            </label>
            <div className="mb-3 flex justify-between">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="mb-5 flex justify-between">
              <span>Tax (5%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="mb-5 flex justify-between text-2xl font-black">
              <span>Total Payable</span>
              <span className="text-brand-burnt">{formatCurrency(total)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={handleHoldOrder} disabled={cart.length === 0}>
                Hold Order
              </Button>
              <Button variant="secondary" onClick={() => handlePrint()} disabled={cart.length === 0 && !lastInvoice}>
                Print Bill
              </Button>
            </div>
            <Button className="mt-4 w-full" onClick={handleCheckout} disabled={cart.length === 0 || checkingOut}>
              {checkingOut ? "Processing..." : "Confirm Order (F2)"}
            </Button>
          </div>
        </aside>
      </div>
    </main>
  );
}
