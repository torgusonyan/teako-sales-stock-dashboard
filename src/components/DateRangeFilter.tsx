"use client";

import { useEffect, useState } from "react";

/**
 * Filter rentang tanggal sisi-klien. Menyembunyikan elemen [data-date="YYYY-MM-DD"]
 * di dalam container ber-id {scope} yang di luar rentang dari–sampai.
 * Juga menyembunyikan grup [data-group] yang semua anaknya tersembunyi.
 */
export default function DateRangeFilter({ scope }: { scope: string }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    const root = document.getElementById(scope);
    if (!root) return;
    const items = root.querySelectorAll<HTMLElement>("[data-date]");
    items.forEach((el) => {
      const d = el.getAttribute("data-date") || "";
      const okFrom = !from || d >= from;
      const okTo = !to || d <= to;
      el.style.display = okFrom && okTo ? "" : "none";
    });
    root.querySelectorAll<HTMLElement>("[data-group]").forEach((g) => {
      const anyVisible = Array.from(
        g.querySelectorAll<HTMLElement>("[data-date]")
      ).some((el) => el.style.display !== "none");
      g.style.display = anyVisible ? "" : "none";
    });
  }, [from, to, scope]);

  return (
    <div className="card grid grid-cols-2 gap-3">
      <label className="field">
        <span className="text-xs">Dari tanggal</span>
        <input type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
      </label>
      <label className="field">
        <span className="text-xs">Sampai tanggal</span>
        <input type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
      </label>
      {(from || to) && (
        <button
          type="button"
          className="btn btn-ghost col-span-2 py-1 text-xs"
          onClick={() => {
            setFrom("");
            setTo("");
          }}
        >
          Hapus filter tanggal
        </button>
      )}
    </div>
  );
}
