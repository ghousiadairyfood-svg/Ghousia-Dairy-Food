import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getProduct, formatPKR } from "./products";
import type { Product } from "./products";

export type CartItem = { id: string; name: string; qty: number };

export function getCartOrderSummary(items: CartItem[]) {
  const rows = items.map((i) => {
    const p = getProduct(i.id);
    const price = p?.price;
    const subtotal = price != null ? price * i.qty : undefined;
    return { i, p, price, subtotal };
  });
  const totalItems = items.reduce((a, i) => a + i.qty, 0);
  const knownTotal = rows.reduce((a, r) => a + (r.subtotal ?? 0), 0);
  const hasUnpriced = rows.some((r) => r.price == null);
  return { rows, totalItems, knownTotal, hasUnpriced };
}

export function cartPriceText(row: ReturnType<typeof getCartOrderSummary>["rows"][number]) {
  if (row.price == null) return "Price on confirmation";
  const unit = row.p?.unit ? ` ${row.p.unit}` : "";
  const subtotal =
    row.subtotal != null && row.subtotal !== row.price ? ` · ${formatPKR(row.subtotal)}` : "";
  return `${formatPKR(row.price)}${unit}${subtotal}`;
}

export function buildOrderMessage(items: CartItem[]) {
  if (!items.length) return "";
  const { rows, knownTotal, hasUnpriced } = getCartOrderSummary(items);
  const date = new Date().toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" });
  return [
    `Assalam-o-Alaikum! 🌿`,
    ``,
    `I would like to place an order from *Ghousia Dairy Food*.`,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    `🛒 *MY ORDER*`,
    `━━━━━━━━━━━━━━━━━━`,
    ...rows.map((r, idx) => {
      const unit = r.p?.unit ? ` / ${r.p.unit}` : "";
      const lineTotal = r.subtotal != null && r.qty > 1 ? `  ➜ ${formatPKR(r.subtotal)}` : "";
      const price = r.price != null ? `  @${formatPKR(r.price)}${unit}${lineTotal}` : "";
      return `${idx + 1}. *${r.i.name}* × ${r.i.qty}${price}`;
    }),
    ``,
    knownTotal > 0
      ? `💰 *Estimated Total:* ${formatPKR(knownTotal)}${hasUnpriced ? "\n   _(some items to be confirmed)_" : ""}`
      : `💰 Kindly confirm the total amount.`,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    `📋 *DELIVERY DETAILS*`,
    `━━━━━━━━━━━━━━━━━━`,
    `📍 Address:`,
    `📞 Contact Number:`,
    `🕐 Preferred Time:`,
    ``,
    `📅 Order Date: ${date}`,
    ``,
    `━━━━━━━━━━━━━━━━━━`,
    `If you have any special requests — custom quantity, gift packing, or any changes — please let me know. I look forward to hearing from you! 😊`,
    ``,
    `*Ghousia Dairy Food* | Pure Dairy · Fresh Mithai · Quality Bakers`,
    `📞 0322-7302121 | Suraj Kund Road, Pull Thokar, Multan`,
  ].join("\n");
}

type CartState = {
  items: CartItem[];
  add: (p: Product) => void;
  remove: (id: string) => void;
  setQty: (id: string, qty: number) => void;
  clear: () => void;
  count: () => number;
};

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (p) =>
        set((s) => {
          const existing = s.items.find((i) => i.id === p.id);
          if (existing)
            return { items: s.items.map((i) => (i.id === p.id ? { ...i, qty: i.qty + 1 } : i)) };
          return { items: [...s.items, { id: p.id, name: p.name, qty: 1 }] };
        }),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      setQty: (id, qty) =>
        set((s) => ({
          items:
            qty <= 0
              ? s.items.filter((i) => i.id !== id)
              : s.items.map((i) => (i.id === id ? { ...i, qty } : i)),
        })),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((a, i) => a + i.qty, 0),
    }),
    { name: "gdf-cart" },
  ),
);
