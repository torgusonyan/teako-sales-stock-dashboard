"use client";

import { useMemo } from "react";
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
import DownloadPdfButton from "@/components/DownloadPdfButton";

const STATUS_COLOR: Record<string, string> = {
  aman: "#22c55e",
  menipis: "#f59e0b",
  habis: "#ef4444",
};

export default function StockDashboard({ stock }: { stock: MaterialStock[] }) {
  const statusDist = useMemo(() => {
    const map = new Map<string, number>();
    stock.forEach((m) => map.set(m.status_stok, (map.get(m.status_stok) ?? 0) + 1));
    return Array.from(map, ([name, value]) => ({ name, value }));
  }, [stock]);

  const topUsed = useMemo(
    () =>
      [...stock]
        .sort((a, b) => Number(b.total_keluar) - Number(a.total_keluar))
        .slice(0, 8)
        .map((m) => ({ name: m.nama_material, keluar: Number(m.total_keluar) })),
    [stock]
  );

  const lowStock = useMemo(
    () => stock.filter((m) => m.status_stok !== "aman"),
    [stock]
  );

  const totalLeft = stock.reduce((a, m) => a + Number(m.quantity_left), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Dashboard Stok Material</h1>
        <DownloadPdfButton targetId="stock-report" filename="dashboard-stok" />
      </div>

      <div id="stock-report" className="space-y-6">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <KpiCard label="Jenis Material" value={formatNumber(stock.length)} />
          <KpiCard label="Total Sisa Stok" value={formatNumber(totalLeft)} />
          <KpiCard
            label="Perlu Restok"
            value={formatNumber(lowStock.length)}
            hint="status menipis / habis"
          />
          <KpiCard
            label="Stok Habis"
            value={formatNumber(stock.filter((m) => m.status_stok === "habis").length)}
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">Distribusi Status Stok</h2>
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={statusDist} dataKey="value" nameKey="name" outerRadius={100} label>
                  {statusDist.map((s, i) => (
                    <Cell key={i} fill={STATUS_COLOR[s.name] ?? "#64748b"} />
                  ))}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold">Material Terbanyak Terpakai</h2>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topUsed} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="keluar" fill="#1e3a5f" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold">Material Perlu Restok</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">ID</th>
                  <th className="th">Nama Material</th>
                  <th className="th">Sisa</th>
                  <th className="th">Min.</th>
                  <th className="th">Status</th>
                  <th className="th">Lokasi</th>
                </tr>
              </thead>
              <tbody>
                {lowStock.map((m) => (
                  <tr key={m.id_material}>
                    <td className="td">{m.id_material}</td>
                    <td className="td">{m.nama_material}</td>
                    <td className="td">{formatNumber(m.quantity_left)}</td>
                    <td className="td">{formatNumber(m.stok_minimum)}</td>
                    <td className="td">
                      <span className={`badge badge-${m.status_stok}`}>{m.status_stok}</span>
                    </td>
                    <td className="td">{m.lokasi_penyimpanan ?? "-"}</td>
                  </tr>
                ))}
                {lowStock.length === 0 && (
                  <tr>
                    <td className="td" colSpan={6}>
                      Semua material dalam status aman.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
