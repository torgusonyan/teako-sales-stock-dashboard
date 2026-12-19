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
      const t = new Date(s.tanggal_beli);
      return t >= from && t < to;
    })
    .reduce((acc, s) => acc + Number(s.total), 0);
}

// Performance periode saat ini vs sebelumnya untuk day/week/month/year
export function periodGrowth(sales: Sale[], g: Granularity): number {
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
  return growthPercent(current, previous);
}

export function computeKpi(
  sales: Sale[],
  products: Product[],
  stock: MaterialStock[],
  costs: OperationalCost[] = []
) {
  const totalRevenue = sales.reduce((a, s) => a + Number(s.total), 0);

  const costByProduct = new Map(products.map((p) => [p.id_product, Number(p.harga_modal)]));
  const totalCost = sales.reduce(
    (a, s) => a + Number(s.quantity) * (costByProduct.get(s.id_product ?? "") ?? 0),
    0
  );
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
