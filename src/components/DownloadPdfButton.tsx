"use client";

import { useState } from "react";

export default function DownloadPdfButton({
  targetId,
  filename,
}: {
  targetId: string;
  filename: string;
}) {
  const [loading, setLoading] = useState(false);

  async function handleDownload() {
    setLoading(true);
    try {
      const el = document.getElementById(targetId);
      if (!el) return;
      const [{ default: html2canvas }, { default: jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(el, {
        scale: 2,
        backgroundColor: getComputedStyle(document.body).backgroundColor,
      });
      const img = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: "a4" });
      const pw = pdf.internal.pageSize.getWidth();
      const ph = pdf.internal.pageSize.getHeight();
      const ratio = Math.min(pw / canvas.width, ph / canvas.height);
      const w = canvas.width * ratio;
      const h = canvas.height * ratio;
      pdf.addImage(img, "PNG", (pw - w) / 2, 20, w, h);
      pdf.save(`${filename}.pdf`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button onClick={handleDownload} className="btn btn-primary w-full" disabled={loading}>
      {loading ? "Menyiapkan..." : "Unduh PDF"}
    </button>
  );
}
