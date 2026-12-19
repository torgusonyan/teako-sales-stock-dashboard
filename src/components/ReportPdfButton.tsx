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
  periodLabel,
}: {
  sales: Sale[];
  products: Product[];
  stock: MaterialStock[];
  costs?: OperationalCost[];
  periodLabel?: string;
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

      // kursor vertikal terpusat di objek state kecil
      const S = { y: 0 };
      const ensure = (needed: number) => {
        if (S.y + needed > pageH - margin) {
          doc.addPage();
          S.y = margin;
        }
      };

      // --- Header band ---
      doc.setFillColor(198, 244, 50);
      doc.rect(0, 0, pageW, 72, "F");
      doc.setTextColor(20, 20, 20);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("Teako Cups", margin, 34);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("Laporan Penjualan & Stok", margin, 52);

      // "Dibuat" + periode digabung di kanan header
      const dibuat = `Dibuat: ${new Date().toLocaleString("id-ID")}`;
      const periodeTxt = periodLabel ? `Periode: ${periodLabel}` : "";
      doc.text(dibuat, pageW - margin, 34, { align: "right" });
      if (periodeTxt) doc.text(periodeTxt, pageW - margin, 52, { align: "right" });

      S.y = 100;

      // --- helper judul seksi (menggeser kursor sendiri) ---
      const sectionTitle = (text: string) => {
        ensure(40);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(20, 20, 20);
        doc.text(text, margin, S.y);
        doc.setDrawColor(198, 244, 50);
        doc.setLineWidth(2);
        doc.line(margin, S.y + 5, margin + 54, S.y + 5);
        doc.setFont("helvetica", "normal");
        S.y += 24; // jarak aman sebelum konten -> tidak lagi tabrakan
      };

      // ===== Ringkasan KPI =====
      sectionTitle("Ringkasan KPI");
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
      ];
      doc.setFontSize(10);
      kpiRows.forEach(([k, v]) => {
        ensure(16);
        doc.setTextColor(120, 120, 120);
        doc.text(k, margin, S.y);
        doc.setTextColor(20, 20, 20);
        doc.setFont("helvetica", "bold");
        doc.text(String(v), pageW - margin, S.y, { align: "right" });
        doc.setFont("helvetica", "normal");
        S.y += 16;
      });
      S.y += 10;

      // ===== Rincian Penjualan =====
      sectionTitle("Rincian Penjualan");
      const nameOf = (id: string | null) =>
        products.find((p) => p.id_product === id)?.nama_produk ?? "-";
      drawTable(
        doc,
        S,
        margin,
        pageH,
        ["No. Penjualan", "Produk", "Qty", "Total", "Tanggal", "Bayar"],
        sales
          .slice(0, 80)
          .map((s) => [
            s.nomor_penjualan ?? "-",
            nameOf(s.id_product),
            formatNumber(s.quantity),
            formatIDR(s.total),
            formatDate(s.tanggal_beli),
            s.tipe_pembayaran,
          ])
      );
      S.y += 10;

      // ===== Posisi Stok Bahan =====
      sectionTitle("Posisi Stok Bahan");
      drawTable(
        doc,
        S,
        margin,
        pageH,
        ["ID", "Nama Bahan", "Masuk", "Keluar", "Sisa", "Status"],
        stock.map((m) => [
          m.id_material,
          m.nama_material,
          formatNumber(m.total_masuk),
          formatNumber(m.total_keluar),
          formatNumber(m.quantity_left),
          m.status_stok,
        ])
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

// tabel manual ringan; S.y dibagikan agar kursor konsisten
function drawTable(
  doc: any,
  S: { y: number },
  margin: number,
  pageH: number,
  headers: string[],
  rows: string[][]
) {
  const pageW = doc.internal.pageSize.getWidth();
  const usable = pageW - margin * 2;
  const colW = usable / headers.length;

  const drawHeader = () => {
    doc.setFillColor(30, 41, 59);
    doc.rect(margin, S.y, usable, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    headers.forEach((h, i) => doc.text(h, margin + 4 + i * colW, S.y + 13));
    S.y += 20;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(20, 20, 20);
  };

  drawHeader();
  if (rows.length === 0) {
    doc.setTextColor(120, 120, 120);
    doc.text("Tidak ada data.", margin + 4, S.y + 13);
    S.y += 20;
    return;
  }
  rows.forEach((r, idx) => {
    if (S.y > pageH - margin - 16) {
      doc.addPage();
      S.y = margin;
      drawHeader();
    }
    if (idx % 2 === 0) {
      doc.setFillColor(244, 244, 244);
      doc.rect(margin, S.y, usable, 16, "F");
    }
    doc.setFontSize(8);
    doc.setTextColor(20, 20, 20);
    r.forEach((cell, i) => {
      const text = String(cell);
      const clipped = text.length > 24 ? text.slice(0, 23) + "…" : text;
      doc.text(clipped, margin + 4 + i * colW, S.y + 11);
    });
    S.y += 16;
  });
}
