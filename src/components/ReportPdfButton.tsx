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
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fileName = `laporan-teako-cups-${new Date().toISOString().slice(0, 10)}.pdf`;

  // Bangun dokumen PDF (dipakai utk preview & unduh).
  async function buildDoc() {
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

      // --- helper judul seksi: beri jarak ATAS + bawah agar tak menempel tabel ---
      const sectionTitle = (text: string, topGap = 26) => {
        S.y += topGap; // ruang sebelum judul (pemisah dari konten sebelumnya)
        ensure(44);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(20, 20, 20);
        doc.text(text, margin, S.y);
        doc.setDrawColor(198, 244, 50);
        doc.setLineWidth(2);
        doc.line(margin, S.y + 5, margin + 54, S.y + 5);
        doc.setFont("helvetica", "normal");
        S.y += 22; // jarak aman sebelum konten
      };

      // ===== Ringkasan KPI =====
      sectionTitle("Ringkasan KPI", 0);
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
            formatIDR(Number(s.total) + Number(s.addons_total ?? 0)),
            formatDate(s.tanggal_beli),
            s.tipe_pembayaran,
          ]),
        [2.4, 3, 0.9, 1.7, 1.6, 1.1]
      );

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
        ]),
        [1, 3.2, 1, 1, 1, 1.2]
      );

      return doc;
  }

  // Buka pratinjau: render PDF ke blob URL lalu tampilkan di modal (iframe).
  async function openPreview() {
    setLoading(true);
    try {
      const doc = await buildDoc();
      const url = doc.output("bloburl") as unknown as string;
      setPreviewUrl(url);
    } finally {
      setLoading(false);
    }
  }

  // Unduh langsung (tanpa pratinjau).
  async function download() {
    setLoading(true);
    try {
      const doc = await buildDoc();
      doc.save(fileName);
    } finally {
      setLoading(false);
    }
  }

  function closePreview() {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <button onClick={openPreview} className="btn btn-ghost w-full" disabled={loading}>
          {loading ? "Menyiapkan..." : "Pratinjau"}
        </button>
        <button onClick={download} className="btn btn-primary w-full" disabled={loading}>
          {loading ? "Menyiapkan..." : "Unduh PDF"}
        </button>
      </div>

      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col p-3"
          style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={closePreview}
        >
          <div
            className="mx-auto flex h-full w-full max-w-3xl flex-col overflow-hidden rounded-xl"
            style={{ background: "var(--surface)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="text-sm font-semibold">Pratinjau Laporan</span>
              <div className="flex gap-2">
                <button
                  className="btn btn-primary px-3 py-1 text-sm"
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = previewUrl;
                    a.download = fileName;
                    a.click();
                  }}
                >
                  Unduh
                </button>
                <button className="btn btn-ghost px-3 py-1 text-sm" onClick={closePreview}>
                  Tutup
                </button>
              </div>
            </div>
            <iframe title="Pratinjau PDF" src={previewUrl} className="h-full w-full flex-1" style={{ border: 0 }} />
          </div>
        </div>
      )}
    </>
  );
}

// tabel manual ringan; lebar kolom proporsional (weights) agar tidak tabrakan.
function drawTable(
  doc: any,
  S: { y: number },
  margin: number,
  pageH: number,
  headers: string[],
  rows: string[][],
  weights?: number[]
) {
  const pageW = doc.internal.pageSize.getWidth();
  const usable = pageW - margin * 2;
  const n = headers.length;
  const w = weights && weights.length === n ? weights : headers.map(() => 1);
  const wSum = w.reduce((a, b) => a + b, 0);
  const colW = w.map((x) => (x / wSum) * usable);
  // posisi x awal tiap kolom
  const colX: number[] = [];
  let acc = margin;
  for (let i = 0; i < n; i++) {
    colX.push(acc);
    acc += colW[i];
  }
  const pad = 4;

  // potong teks agar muat di lebar kolomnya (approx via getTextWidth)
  const fit = (text: string, maxW: number) => {
    let t = String(text);
    if (doc.getTextWidth(t) <= maxW) return t;
    while (t.length > 1 && doc.getTextWidth(t + "…") > maxW) t = t.slice(0, -1);
    return t + "…";
  };

  const drawHeader = () => {
    doc.setFillColor(30, 41, 59);
    doc.rect(margin, S.y, usable, 20, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    headers.forEach((h, i) => doc.text(fit(h, colW[i] - pad * 2), colX[i] + pad, S.y + 13));
    S.y += 20;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(20, 20, 20);
  };

  drawHeader();
  if (rows.length === 0) {
    doc.setTextColor(120, 120, 120);
    doc.text("Tidak ada data.", margin + pad, S.y + 13);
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
      doc.text(fit(cell, colW[i] - pad * 2), colX[i] + pad, S.y + 11);
    });
    S.y += 16;
  });
}
