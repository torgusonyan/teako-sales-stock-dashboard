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
import type { Sale, Product } from "@/lib/types";
import { formatIDR } from "@/lib/format";
import DownloadPdfButton from "@/components/DownloadPdfButton";

type Granularity = "harian" | "mingguan" | "bulanan" | "tahunan";

const COLORS = ["#1e3a5f", "#2d5580", "#8ab63f", "#f59e0b", "#ef4444", "#6366f1"];

function bucketKey(dateStr: string, g: Granularity): string {
  const d = new Date(dateStr);
  if (g === "harian") return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
  if (g === "mingguan") {
    const onejan = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
    return `Mg ${week}/${d.getFullYear()}`;
  }
  if (g === "bulanan")
    return d.toLocaleDateString("id-ID", { month: "short", year: "numeric" });
  return `${d.getFullYear()}`;
}

export default function SalesDashboard({
  sales,
  products,
}: {
  sales: Sale[];
  products: Product[];
}) {
  const [g, setG] = useState<Granularity>("bulanan");

  const timeSeries = useMemo(() => {
    const map = new Map<string, number>();
    sales.forEach((s) => {
      const k = bucketKey(s.tanggal_beli, g);
      map.set(k, (map.get(k) ?? 0) + Number(s.total));
    });
    return Array.from(map, ([periode, total]) => ({ periode, total }));
  }, [sales, g]);

  const byPayment = useMemo(() => {
    const map = new Map<string, number>();
    sales.forEach((s) =>
      map.set(s.tipe_pembayaran, (map.get(s.tipe_pembayaran) ?? 0) + Number(s.total))
    );
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [sales]);

  const byProduct = useMemo(() => {
    const map = new Map<string, number>();
    sales.forEach((s) => {
      const name =
        products.find((p) => p.id_product === s.id_product)?.nama_produk ??
        s.id_product ??
        "Lainnya";
      map.set(name, (map.get(name) ?? 0) + Number(s.total));
    });
    return Array.from(map, ([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 8);
  }, [sales, products]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">Dashboard Penjualan</h1>
        <div className="flex items-center gap-2">
          <div className="flex overflow-hidden rounded-md border" style={{ borderColor: "var(--border)" }}>
            {(["harian", "mingguan", "bulanan", "tahunan"] as Granularity[]).map((opt) => (
              <button
                key={opt}
                onClick={() => setG(opt)}
                className={`px-3 py-1.5 text-sm capitalize ${
                  g === opt ? "bg-brand text-white" : ""
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
          <DownloadPdfButton targetId="sales-report" filename="dashboard-penjualan" />
        </div>
      </div>

      <div id="sales-report" className="space-y-6">
        <div className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold">Tren Penjualan ({g})</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis dataKey="periode" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} width={80} />
              <Tooltip formatter={(v: number) => formatIDR(v)} />
              <Bar dataKey="total" fill="#1e3a5f" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">Penjualan per Tipe Pembayaran</h2>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={byPayment} dataKey="value" nameKey="name" outerRadius={100} label>
                  {byPayment.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip formatter={(v: number) => formatIDR(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">Produk Terlaris (nilai)</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={byProduct} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v: number) => formatIDR(v)} />
                <Bar dataKey="total" fill="#8ab63f" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
