import type { Sale, MaterialStock, Product, OperationalCost } from "@/lib/types";
import { growthPercent } from "@/lib/format";

type Granularity = "day" | "week" | "month" | "year";

function startOf(date: Date, g: Granularity): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  if (g === "day") return d;
  if (g === "week") {
    const day = (d.getDay() + 6) % 7; // Senin sebagai awal pekan
    d.setDate(d.getDate() - day);
    return d;
  }
  if (g === "month") {
    d.setDate(1);
    return d;
  }
  d.setMonth(0, 1);
  return d;
}

function sumRange(sales: Sale[], from: Date, to: Date): number {
  return sales
    .filter((s) => {
      const t = parseLocal(s.tanggal_beli);
      return t >= from.getTime() && t < to.getTime();
    })
    .reduce((acc, s) => acc + Number(s.total) + Number(s.addons_total ?? 0), 0);
}

// Performance periode saat ini vs sebelumnya untuk day/week/month/year
export function periodGrowth(sales: Sale[], g: Granularity): number | null {
  const now = new Date();
  const currentStart = startOf(now, g);
  const step =
    g === "day" ? 1 : g === "week" ? 7 : g === "month" ? 30 : 365; // perkiraan untuk batas
  const prevStart = new Date(currentStart);
  if (g === "year") prevStart.setFullYear(prevStart.getFullYear() - 1);
  else if (g === "month") prevStart.setMonth(prevStart.getMonth() - 1);
  else prevStart.setDate(prevStart.getDate() - step);

  const nextStart = new Date(currentStart);
  if (g === "year") nextStart.setFullYear(nextStart.getFullYear() + 1);
  else if (g === "month") nextStart.setMonth(nextStart.getMonth() + 1);
  else nextStart.setDate(nextStart.getDate() + step);

  const current = sumRange(sales, currentStart, nextStart);
  const previous = sumRange(sales, prevStart, currentStart);
  // Tak ada data periode sebelumnya -> tak bisa dibandingkan (null = "baru").
  if (previous === 0) return null;
  return growthPercent(current, previous);
}

export type Period = "harian" | "mingguan" | "bulanan" | "tahunan" | "all" | "custom";

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

// Rentang tanggal untuk periode terpilih. 'all' -> tak terbatas.
export function periodRange(period: Period, custom?: { from?: string; to?: string }): DateRange {
  const now = new Date();
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  // Batas atas = AKHIR hari ini (23:59:59.999), bukan "now" instan.
  // tanggal_beli adalah timestamptz; penjualan hari ini bisa ber-jam lebih
  // besar dari "now" instan (mis. zona waktu / jam lokal) -> jangan terpotong.
  const endToday = new Date(now);
  endToday.setHours(23, 59, 59, 999);

  if (period === "all") return { from: null, to: null };
  if (period === "custom") {
    return {
      from: custom?.from ? new Date(custom.from + "T00:00:00") : null,
      to: custom?.to ? new Date(custom.to + "T23:59:59") : null,
    };
  }
  if (period === "harian") return { from: start, to: endToday };
  if (period === "mingguan") {
    const d = new Date(start);
    const day = (d.getDay() + 6) % 7; // Senin awal pekan
    d.setDate(d.getDate() - day);
    return { from: d, to: endToday };
  }
  if (period === "bulanan") {
    const d = new Date(start);
    d.setDate(1);
    return { from: d, to: endToday };
  }
  // tahunan
  const d = new Date(start);
  d.setMonth(0, 1);
  return { from: d, to: endToday };
}

function parseLocal(dateStr: string): number {
  // String date-only diparse sebagai tengah malam LOKAL, bukan UTC.
  const s = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr + "T00:00:00" : dateStr;
  return new Date(s).getTime();
}

function inRange(dateStr: string, range: DateRange): boolean {
  const t = parseLocal(dateStr);
  if (range.from && t < range.from.getTime()) return false;
  if (range.to && t > range.to.getTime()) return false;
  return true;
}

export function filterByPeriod<T extends { date: string }>(items: T[], range: DateRange): T[] {
  if (!range.from && !range.to) return items;
  return items.filter((i) => inRange(i.date, range));
}

export function computeKpi(
  sales: Sale[],
  products: Product[],
  stock: MaterialStock[],
  costs: OperationalCost[] = []
) {
  // Omzet penjualan = total produk (generated) + omzet add-on.
  const saleRevenue = (s: Sale) => Number(s.total) + Number(s.addons_total ?? 0);
  const totalRevenue = sales.reduce((a, s) => a + saleRevenue(s), 0);

  // Omzet per tipe pembayaran
  const qrisRevenue = sales
    .filter((s) => s.tipe_pembayaran === "qris")
    .reduce((a, s) => a + saleRevenue(s), 0);
  const tunaiRevenue = sales
    .filter((s) => s.tipe_pembayaran === "tunai")
    .reduce((a, s) => a + saleRevenue(s), 0);

  // "Total Penjualan Maya": penjualan Minuman Kulkas (MR) + Ice Cream (IC) saja.
  const mayaCategories = new Set(["MR", "IC"]);
  const productCategory = new Map(products.map((p) => [p.id_product, p.kategori]));
  const mayaRevenue = sales.reduce((a, s) => {
    const kat = s.id_product ? productCategory.get(s.id_product) : null;
    return kat && mayaCategories.has(kat) ? a + saleRevenue(s) : a;
  }, 0);

  // HPP dari snapshot per penjualan (strict B: resep saja, 0 bila tak ada resep).
  // Baris lama tanpa snapshot (null) dianggap 0.
  const totalCost = sales.reduce((a, s) => a + Number(s.hpp_snapshot ?? 0), 0);
  const grossProfit = totalRevenue - totalCost;

  // total biaya operasional pada periode data yang diberikan
  const totalOpFee = costs.reduce((a, c) => a + Number(c.nominal), 0);
  // laba bersih = laba kotor - biaya operasional
  const cleanProfit = grossProfit - totalOpFee;

  // Produk terlaris (berdasarkan qty)
  const qtyByProduct = new Map<string, number>();
  sales.forEach((s) => {
    if (!s.id_product) return;
    qtyByProduct.set(s.id_product, (qtyByProduct.get(s.id_product) ?? 0) + Number(s.quantity));
  });
  let topProduct = "-";
  let topQty = -1;
  qtyByProduct.forEach((qty, id) => {
    if (qty > topQty) {
      topQty = qty;
      topProduct = products.find((p) => p.id_product === id)?.nama_produk ?? id;
    }
  });

  // Stok
  const sisaStok = stock.reduce((a, m) => a + Number(m.quantity_left), 0);
  const jumlahStok = stock.length;
  let topUsed = "-";
  let topUsedQty = -1;
  stock.forEach((m) => {
    if (Number(m.total_keluar) > topUsedQty) {
      topUsedQty = Number(m.total_keluar);
      topUsed = m.nama_material;
    }
  });

  return {
    totalRevenue,
    qrisRevenue,
    tunaiRevenue,
    mayaRevenue,
    grossProfit,
    cleanProfit,
    totalOpFee,
    totalSales: sales.length,
    topProduct,
    sisaStok,
    jumlahStok,
    topUsed,
    growth: {
      day: periodGrowth(sales, "day"),
      week: periodGrowth(sales, "week"),
      month: periodGrowth(sales, "month"),
      year: periodGrowth(sales, "year"),
    },
  };
}
