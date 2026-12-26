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
import { periodRange, type Period } from "@/lib/kpi";
import PageHeader from "@/components/PageHeader";

type Granularity = "harian" | "mingguan" | "bulanan" | "tahunan";

const LIME = "#c6f432";
const NEUTRAL = "#d9d9d9";
const COLORS = ["#c6f432", "#111111", "#9aa0a8", "#aee028", "#5b6472", "#e4e4e4"];

function bucketKey(dateStr: string, g: Granularity): string {
  const d = new Date(dateStr);
  if (g === "harian") return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short" });
  if (g === "mingguan") {
    const onejan = new Date(d.getFullYear(), 0, 1);
    const week = Math.ceil(((d.getTime() - onejan.getTime()) / 86400000 + onejan.getDay() + 1) / 7);
    return `Mg${week}`;
  }
  if (g === "bulanan") return d.toLocaleDateString("id-ID", { month: "short" });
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

  // Penjualan dalam periode terpilih (hari ini / pekan ini / bulan ini / tahun ini).
  // Dipakai utk Per Tipe Pembayaran & Produk Terlaris agar ikut berubah saat
  // periode diganti. (Tren Penjualan tetap menampilkan seluruh data, dikelompokkan.)
  const inPeriod = useMemo(() => {
    const range = periodRange(g as Period);
    const parse = (ds: string) => {
      const s = /^\d{4}-\d{2}-\d{2}$/.test(ds) ? ds + "T00:00:00" : ds;
      return new Date(s).getTime();
    };
    return sales.filter((s) => {
      const t = parse(s.tanggal_beli);
      if (range.from && t < range.from.getTime()) return false;
      if (range.to && t > range.to.getTime()) return false;
      return true;
    });
  }, [sales, g]);

  const timeSeries = useMemo(() => {
    const map = new Map<string, number>();
    sales.forEach((s) => {
      const k = bucketKey(s.tanggal_beli, g);
      map.set(k, (map.get(k) ?? 0) + Number(s.total) + Number(s.addons_total ?? 0));
    });
    const arr = Array.from(map, ([periode, total]) => ({ periode, total }));
    const maxIdx = arr.reduce((mi, cur, i, a) => (cur.total > a[mi].total ? i : mi), 0);
    return arr.map((d, i) => ({ ...d, fill: i === maxIdx ? LIME : NEUTRAL }));
  }, [sales, g]);

  const byPayment = useMemo(() => {
    const map = new Map<string, number>();
    inPeriod.forEach((s) =>
      map.set(s.tipe_pembayaran, (map.get(s.tipe_pembayaran) ?? 0) + Number(s.total) + Number(s.addons_total ?? 0))
    );
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [inPeriod]);

  const byProduct = useMemo(() => {
    const map = new Map<string, number>();
    inPeriod.forEach((s) => {
      const name =
        products.find((p) => p.id_product === s.id_product)?.nama_produk ?? s.id_product ?? "Lainnya";
      map.set(name, (map.get(name) ?? 0) + Number(s.total));
    });
    return Array.from(map, ([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [inPeriod, products]);

  return (
    <div className="space-y-5">
      <PageHeader title="Penjualan" showBack />

      <div id="sales-report" className="space-y-4">
        {/* pill selector */}
        <div className="flex gap-1 overflow-x-auto rounded-full p-1" style={{ background: "var(--surface)" }}>
          {(["harian", "mingguan", "bulanan", "tahunan"] as Granularity[]).map((opt) => (
            <button
              key={opt}
              onClick={() => setG(opt)}
              className={`pill flex-1 capitalize ${g === opt ? "pill-active" : ""}`}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">Tren Penjualan ({g})</h2>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={timeSeries}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
              <XAxis dataKey="periode" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} width={40} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: "var(--surface-2)", radius: 8 }}
                formatter={(v: number) => formatIDR(v)}
              />
              <Bar
                dataKey="total"
                radius={[8, 8, 8, 8]}
                animationDuration={700}
                activeBar={{ fill: LIME, stroke: "var(--accent-ink)", strokeWidth: 1 }}
              >
                {timeSeries.map((d, i) => (
                  <Cell key={i} fill={d.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">
            Per Tipe Pembayaran{" "}
            <span className="font-normal capitalize" style={{ color: "var(--muted)" }}>
              ({g})
            </span>
          </h2>
          {byPayment.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              Belum ada penjualan pada periode ini.
            </div>
          ) : (
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={byPayment}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={95}
                paddingAngle={2}
                animationDuration={700}
                stroke="none"
              >
                {byPayment.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="none" />
                ))}
              </Pie>
              <Legend />
              <Tooltip formatter={(v: number) => formatIDR(v)} />
            </PieChart>
          </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h2 className="mb-3 text-sm font-semibold">
            Produk Terlaris{" "}
            <span className="font-normal capitalize" style={{ color: "var(--muted)" }}>
              ({g})
            </span>
          </h2>
          {byProduct.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: "var(--muted)" }}>
              Belum ada penjualan pada periode ini.
            </div>
          ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={byProduct} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: "var(--surface-2)", radius: 8 }}
                formatter={(v: number) => formatIDR(v)}
              />
              <Bar
                dataKey="total"
                fill={LIME}
                radius={[8, 8, 8, 8]}
                animationDuration={700}
                activeBar={{ fill: "var(--accent-ink)", opacity: 0.85 }}
              />
            </BarChart>
          </ResponsiveContainer>
          )}
        </div>

      </div>
    </div>
  );
}
