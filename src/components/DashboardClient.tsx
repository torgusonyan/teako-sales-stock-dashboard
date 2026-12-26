"use client";

import { useMemo, useState } from "react";
import type { Sale, Product, MaterialStock, OperationalCost } from "@/lib/types";
import { computeKpi, periodRange, type Period } from "@/lib/kpi";
import { formatIDR, formatNumber } from "@/lib/format";
import KpiCard from "@/components/KpiCard";
import ReportPdfButton from "@/components/ReportPdfButton";

const OPTIONS: { key: Period; label: string }[] = [
  { key: "harian", label: "Harian" },
  { key: "mingguan", label: "Mingguan" },
  { key: "bulanan", label: "Bulanan" },
  { key: "tahunan", label: "Tahunan" },
  { key: "all", label: "Semua" },
  { key: "custom", label: "Kustom" },
];

export default function DashboardClient({
  sales,
  products,
  stock,
  costs,
}: {
  sales: Sale[];
  products: Product[];
  stock: MaterialStock[];
  costs: OperationalCost[];
}) {
  const [period, setPeriod] = useState<Period>("bulanan");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const range = useMemo(
    () => periodRange(period, { from, to }),
    [period, from, to]
  );

  const periodLabel = useMemo(() => {
    const base = OPTIONS.find((o) => o.key === period)?.label ?? "";
    if (period === "custom" && (from || to)) {
      return `${from || "…"} s/d ${to || "…"}`;
    }
    return base;
  }, [period, from, to]);

  const filteredSales = useMemo(
    () => sales.filter((s) => within(s.tanggal_beli, range)),
    [sales, range]
  );
  const filteredCosts = useMemo(
    () => costs.filter((c) => within(c.tanggal, range)),
    [costs, range]
  );

  // stok bersifat posisi terkini (snapshot), tidak difilter periode
  const kpi = useMemo(
    () => computeKpi(filteredSales, products, stock, filteredCosts),
    [filteredSales, products, stock, filteredCosts]
  );

  return (
    <div className="space-y-5">
      {/* selector periode */}
      <div className="flex gap-1 overflow-x-auto rounded-full p-1" style={{ background: "var(--surface)" }}>
        {OPTIONS.map((o) => (
          <button
            key={o.key}
            onClick={() => setPeriod(o.key)}
            className={`pill whitespace-nowrap ${period === o.key ? "pill-active" : ""}`}
          >
            {o.label}
          </button>
        ))}
      </div>

      {period === "custom" && (
        <div className="card grid grid-cols-2 gap-3">
          <label className="field">
            <span className="text-sm">Dari</span>
            <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="field">
            <span className="text-sm">Sampai</span>
            <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
      )}

      <div id="kpi-report" className="space-y-5">
        <KpiCard label="Total Penjualan (Revenue)" value={formatIDR(kpi.totalRevenue)} accent />

        <div className="grid grid-cols-2 gap-3">
          <KpiCard label="Penjualan QRIS" value={formatIDR(kpi.qrisRevenue)} />
          <KpiCard label="Penjualan Tunai" value={formatIDR(kpi.tunaiRevenue)} />
        </div>

        <KpiCard
          label="Total Penjualan Maya"
          value={formatIDR(kpi.mayaRevenue)}
          hint="Minuman Kulkas + Ice Cream"
        />

        <div className="grid grid-cols-2 gap-3">
          <KpiCard label="Laba Kotor" value={formatIDR(kpi.grossProfit)} />
          <KpiCard label="Laba Bersih" value={formatIDR(kpi.cleanProfit)} hint="setelah biaya operasional" />
          <KpiCard label="Total Biaya Operasional" value={formatIDR(kpi.totalOpFee)} />
          <KpiCard label="Jumlah Transaksi" value={formatNumber(kpi.totalSales)} />
        </div>

        <div>
          <div className="mb-2 px-1 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            Performa Pertumbuhan (vs periode setara sebelumnya)
          </div>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Harian" value="Day-to-Day" delta={kpi.growth.day} />
            <KpiCard label="Mingguan" value="Week-to-Week" delta={kpi.growth.week} />
            <KpiCard label="Bulanan" value="Month-to-Month" delta={kpi.growth.month} />
            <KpiCard label="Tahunan" value="Year-to-Year" delta={kpi.growth.year} />
          </div>
        </div>

        <div>
          <div className="mb-2 px-1 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            Produk &amp; Stok <span style={{ opacity: 0.7 }}>(stok = posisi terkini)</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Produk Terlaris" value={kpi.topProduct} />
            <KpiCard label="Bahan Terpakai" value={kpi.topUsed} />
            <KpiCard label="Sisa Stok (unit)" value={formatNumber(kpi.sisaStok)} />
            <KpiCard label="Jenis Stok" value={formatNumber(kpi.jumlahStok)} />
          </div>
        </div>
      </div>

      <ReportPdfButton
        sales={filteredSales}
        products={products}
        stock={stock}
        costs={filteredCosts}
        periodLabel={periodLabel}
      />
    </div>
  );
}

// Parse tanggal secara LOKAL. String date-only ('2026-12-20') oleh `new Date()`
// dianggap UTC -> di WIB (UTC+7) jadi 07:00, bisa jatuh di luar rentang.
// Append 'T00:00:00' agar diparse sebagai tengah malam waktu lokal.
function parseLocal(dateStr: string): number {
  const s = /^\d{4}-\d{2}-\d{2}$/.test(dateStr) ? dateStr + "T00:00:00" : dateStr;
  return new Date(s).getTime();
}

function within(dateStr: string, range: { from: Date | null; to: Date | null }) {
  const t = parseLocal(dateStr);
  if (range.from && t < range.from.getTime()) return false;
  if (range.to && t > range.to.getTime()) return false;
  return true;
}
