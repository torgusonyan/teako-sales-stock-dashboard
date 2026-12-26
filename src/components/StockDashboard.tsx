"use client";

import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import type { MaterialStock } from "@/lib/types";
import { formatNumber } from "@/lib/format";
import KpiCard from "@/components/KpiCard";
import PageHeader from "@/components/PageHeader";

const STATUS_COLOR: Record<string, string> = {
  aman: "#7ac943",
  menipis: "#f5c542",
  habis: "#ef5350",
};
const LIME = "#c6f432";

// Kategori diturunkan dari ID bahan: 'B-IC-01' -> 'IC', 'BP-01' -> 'BP'.
function katOf(id: string): string {
  const m = id.match(/^B-([A-Z]{2,})-/) || id.match(/^([A-Z]{2,})-/);
  return m ? m[1] : "—";
}

export default function StockDashboard({ stock: allStock }: { stock: MaterialStock[] }) {
  const [statusFilter, setStatusFilter] = useState<"semua" | "aman" | "menipis" | "habis">("semua");
  const [katFilter, setKatFilter] = useState<string>("semua");

  const kategoriList = useMemo(
    () => Array.from(new Set(allStock.map((m) => katOf(m.id_material)))).sort(),
    [allStock]
  );

  const stock = useMemo(
    () =>
      allStock.filter((m) => {
        if (statusFilter !== "semua" && m.status_stok !== statusFilter) return false;
        if (katFilter !== "semua" && katOf(m.id_material) !== katFilter) return false;
        return true;
      }),
    [allStock, statusFilter, katFilter]
  );

  const statusDist = useMemo(() => {
    const map = new Map<string, number>();
    stock.forEach((m) => map.set(m.status_stok, (map.get(m.status_stok) ?? 0) + 1));
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [stock]);

  const topUsed = useMemo(
    () =>
      [...stock]
        .sort((a, b) => Number(b.total_keluar) - Number(a.total_keluar))
        .slice(0, 6)
        .map((m) => ({ name: m.nama_material, keluar: Number(m.total_keluar) })),
    [stock]
  );

  const lowStock = useMemo(() => stock.filter((m) => m.status_stok !== "aman"), [stock]);
  const totalLeft = stock.reduce((a, m) => a + Number(m.quantity_left), 0);

  return (
    <div className="space-y-5">
      <PageHeader title="Stok Bahan" showBack />

      {/* Filter status */}
      <div className="flex gap-1 overflow-x-auto rounded-full p-1" style={{ background: "var(--surface)" }}>
        {(["semua", "aman", "menipis", "habis"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`pill whitespace-nowrap capitalize ${statusFilter === s ? "pill-active" : ""}`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Filter kategori */}
      <div className="flex gap-1 overflow-x-auto rounded-full p-1" style={{ background: "var(--surface)" }}>
        <button
          onClick={() => setKatFilter("semua")}
          className={`pill whitespace-nowrap ${katFilter === "semua" ? "pill-active" : ""}`}
        >
          Semua Kategori
        </button>
        {kategoriList.map((k) => (
          <button
            key={k}
            onClick={() => setKatFilter(k)}
            className={`pill whitespace-nowrap ${katFilter === k ? "pill-active" : ""}`}
          >
            {k}
          </button>
        ))}
      </div>

      {stock.length === 0 && (
        <div className="card text-sm" style={{ color: "var(--muted)" }}>
          Tidak ada bahan untuk filter ini.
        </div>
      )}

      {(() => {
        const negatif = stock.filter((m) => Number(m.quantity_left) < 0);
        if (negatif.length === 0) return null;
        return (
          <div className="card border border-red-300" style={{ background: "rgba(239,83,80,0.08)" }}>
            <div className="text-sm font-semibold text-red-600">
              ⚠ {negatif.length} bahan stoknya minus
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              {negatif.map((m) => `${m.nama_material} (${formatNumber(m.quantity_left)})`).join(", ")}
            </div>
            <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
              Penjualan tetap diizinkan (kebijakan: peringatkan). Segera input stok masuk.
            </div>
          </div>
        );
      })()}

      <div id="stock-report" className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <KpiCard label="Jenis Bahan" value={formatNumber(stock.length)} accent />
          <KpiCard label="Total Sisa Stok" value={formatNumber(totalLeft)} />
          <KpiCard label="Perlu Restok" value={formatNumber(lowStock.length)} hint="menipis / habis" />
          <KpiCard label="Stok Habis" value={formatNumber(stock.filter((m) => m.status_stok === "habis").length)} />
        </div>

        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">Distribusi Status Stok</h2>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={statusDist}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={2}
                animationDuration={700}
                stroke="none"
              >
                {statusDist.map((s, i) => (
                  <Cell key={i} fill={STATUS_COLOR[s.name] ?? "#9aa0a8"} stroke="none" />
                ))}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">Bahan Terbanyak Terpakai</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topUsed} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--surface-2)", radius: 8 }} />
              <Bar
                dataKey="keluar"
                fill={LIME}
                radius={[8, 8, 8, 8]}
                animationDuration={700}
                activeBar={{ fill: "var(--accent-ink)", opacity: 0.85 }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">Bahan Perlu Restok</h2>
          <div className="space-y-2">
            {lowStock.map((m) => (
              <div key={m.id_material} className="soft flex items-center justify-between p-3">
                <div>
                  <div className="text-sm font-medium">{m.nama_material}</div>
                  <div className="text-xs" style={{ color: "var(--muted)" }}>
                    {m.id_material} · sisa {formatNumber(m.quantity_left)} / min {formatNumber(m.stok_minimum)}
                  </div>
                </div>
                <span className={`badge badge-${m.status_stok}`}>{m.status_stok}</span>
              </div>
            ))}
            {lowStock.length === 0 && (
              <div className="text-sm" style={{ color: "var(--muted)" }}>
                Semua bahan dalam status aman.
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
