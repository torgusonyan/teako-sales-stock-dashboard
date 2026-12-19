"use client";

import { useState } from "react";
import type { Sale, MaterialStock, Product, OperationalCost } from "@/lib/types";
import { formatIDR, formatNumber, formatDate } from "@/lib/format";
import { computeKpi } from "@/lib/kpi";

export default function ReportPdfButton({
  sales,
  products,
  stock,
  costs = [],
}: {
  sales: Sale[];
  products: Product[];
  stock: MaterialStock[];
  costs?: OperationalCost[];
}) {
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const kpi = computeKpi(sales, products, stock, costs);

      const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 40;
      let y = margin;

      const line = (gap = 16) => {
        y += gap;
        if (y > pageH - margin) {
          doc.addPage();
          y = margin;
        }
      };

      // --- Header ---
      doc.setFillColor(198, 244, 50); // lime
      doc.rect(0, 0, pageW, 70, "F");
      doc.setTextColor(20, 20, 20);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("Teako Cups", margin, 32);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Laporan Penjualan & Stok", margin, 50);
      doc.text(
        `Dibuat: ${new Date().toLocaleString("id-ID")}`,
        pageW - margin,
        50,
        { align: "right" }
      );
      y = 100;

      // --- Ringkasan KPI ---
      doc.setTextColor(20, 20, 20);
      sectionTitle(doc, "Ringkasan KPI", margin, y);
      line(24);

      const kpiRows: [string, string][] = [
        ["Total Penjualan (Revenue)", formatIDR(kpi.totalRevenue)],
        ["Laba Kotor", formatIDR(kpi.grossProfit)],
        ["Total Biaya Operasional", formatIDR(kpi.totalOpFee)],
        ["Laba Bersih (setelah biaya op.)", formatIDR(kpi.cleanProfit)],
        ["Jumlah Transaksi", formatNumber(kpi.totalSales)],
        ["Produk Terlaris", kpi.topProduct],
        ["Bahan Terbanyak Terpakai", kpi.topUsed],
        ["Sisa Stok (total unit)", formatNumber(kpi.sisaStok)],
        ["Jenis Stok", formatNumber(kpi.jumlahStok)],
        ["Pertumbuhan Harian", `${kpi.growth.day.toFixed(1)}%`],
        ["Pertumbuhan Mingguan", `${kpi.growth.week.toFixed(1)}%`],
        ["Pertumbuhan Bulanan", `${kpi.growth.month.toFixed(1)}%`],
        ["Pertumbuhan Tahunan", `${kpi.growth.year.toFixed(1)}%`],
      ];
      doc.setFontSize(10);
      kpiRows.forEach(([k, v]) => {
        doc.setTextColor(120, 120, 120);
        doc.text(k, margin, y);
        doc.setTextColor(20, 20, 20);
        doc.setFont("helvetica", "bold");
        doc.text(String(v), pageW - margin, y, { align: "right" });
        doc.setFont("helvetica", "normal");
        line(16);
      });

      // --- Tabel Penjualan ---
      line(14);
      sectionTitle(doc, "Rincian Penjualan", margin, y);
      line(22);
      const nameOf = (id: string | null) =>
        products.find((p) => p.id_product === id)?.nama_produk ?? "-";
      drawTable(
        doc,
        ["No. Penjualan", "Produk", "Qty", "Total", "Tanggal", "Bayar"],
        sales
          .slice(0, 60)
          .map((s) => [
            s.nomor_penjualan ?? "-",
            nameOf(s.id_product),
            formatNumber(s.quantity),
            formatIDR(s.total),
            formatDate(s.tanggal_beli),
            s.tipe_pembayaran,
          ]),
        margin,
        () => {
          y = (doc as any).lastAutoY ?? y;
        }
      );
      y = (doc as any)._y ?? y;

      // --- Tabel Stok ---
      ensureSpace(doc, 120);
      sectionTitle(doc, "Posisi Stok Bahan", margin, (doc as any)._y);
      (doc as any)._y += 22;
      drawTable(
        doc,
        ["ID", "Nama Bahan", "Masuk", "Keluar", "Sisa", "Status"],
        stock.map((m) => [
          m.id_material,
          m.nama_material,
          formatNumber(m.total_masuk),
          formatNumber(m.total_keluar),
          formatNumber(m.quantity_left),
          m.status_stok,
        ]),
        margin
      );

      doc.save(`laporan-teako-cups-${new Date().toISOString().slice(0, 10)}.pdf`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={generate} className="btn btn-primary w-full" disabled={loading}>
      {loading ? "Menyiapkan laporan..." : "Unduh Laporan PDF"}
    </button>
  );
}

function sectionTitle(doc: any, text: string, x: number, y: number) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(20, 20, 20);
  doc.text(text, x, y);
  doc.setDrawColor(198, 244, 50);
  doc.setLineWidth(2);
  doc.line(x, y + 4, x + 60, y + 4);
  doc.setFont("helvetica", "normal");
  doc._y = y;
}

function ensureSpace(doc: any, needed: number) {
  const pageH = doc.internal.pageSize.getHeight();
  if ((doc._y ?? 0) + needed > pageH - 40) {
    doc.addPage();
    doc._y = 40;
  }
}

// tabel sederhana manual (tanpa plugin) agar tetap ringan
function drawTable(
  doc: any,
  headers: string[],
  rows: string[][],
  margin: number,
  _onDone?: () => void
) {
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const usable = pageW - margin * 2;
  const colW = usable / headers.length;
  let y = doc._y ?? margin;

  const drawHeader = () => {
    doc.setFillColor(30, 41, 59);
    doc.rect(margin, y, usable, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    headers.forEach((h, i) => doc.text(h, margin + 4 + i * colW, y + 13));
    y += 20;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(20, 20, 20);
  };

  drawHeader();
  if (rows.length === 0) {
    doc.setTextColor(120, 120, 120);
    doc.text("Tidak ada data.", margin + 4, y + 13);
    y += 20;
  }
  rows.forEach((r, idx) => {
    if (y > pageH - 40) {
      doc.addPage();
      y = 40;
      drawHeader();
    }
    if (idx % 2 === 0) {
      doc.setFillColor(244, 244, 244);
      doc.rect(margin, y, usable, 16, "F");
    }
    doc.setFontSize(8);
    doc.setTextColor(20, 20, 20);
    r.forEach((cell, i) => {
      const text = String(cell);
      const clipped = text.length > 22 ? text.slice(0, 21) + "…" : text;
      doc.text(clipped, margin + 4 + i * colW, y + 11);
    });
    y += 16;
  });
  doc._y = y + 10;
}
