import { createClient } from "@/lib/supabase";
import type { CartLine, PaymentMethod, PosInvoice } from "@/lib/types";

export async function createPosInvoice(params: {
  restaurantId: string;
  cashierId: string;
  tableLabel?: string;
  lines: CartLine[];
  paymentMethod: PaymentMethod;
  taxRate?: number;
}) {
  const { restaurantId, cashierId, tableLabel, lines, paymentMethod, taxRate = 0.05 } = params;
  const subtotal = lines.reduce((sum, line) => sum + line.foodItem.price * line.quantity, 0);
  const taxAmount = Math.round(subtotal * taxRate);
  const totalAmount = subtotal + taxAmount;
  const invoiceNumber = `POS-${Date.now().toString(36).toUpperCase()}`;

  const supabase = createClient();
  const { data, error } = await supabase
    .from("pos_invoices")
    .insert({
      restaurant_id: restaurantId,
      cashier_id: cashierId,
      invoice_number: invoiceNumber,
      table_label: tableLabel ?? null,
      subtotal,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      payment_method: paymentMethod,
      payload: {
        items: lines.map((line) => ({
          id: line.foodItem.id,
          name: line.foodItem.name,
          price: line.foodItem.price,
          quantity: line.quantity,
        })),
      },
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as PosInvoice;
}

export async function fetchRecentPosInvoices(restaurantId: string, limit = 10) {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("pos_invoices")
    .select("*")
    .eq("restaurant_id", restaurantId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data as PosInvoice[];
}
