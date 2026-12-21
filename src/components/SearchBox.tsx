"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Pencarian sederhana sisi-klien. Memfilter elemen ber-atribut
 * [data-search] di dalam container ber-id {scope}. Juga menyembunyikan
 * grup kategori ([data-group]) yang semua anaknya tersembunyi.
 */
export default function SearchBox({
  scope,
  placeholder = "Cari…",
}: {
  scope: string;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const root = document.getElementById(scope);
    if (!root) return;
    const term = q.trim().toLowerCase();
    const items = root.querySelectorAll<HTMLElement>("[data-search]");

    items.forEach((el) => {
      const hay = (el.getAttribute("data-search") || "").toLowerCase();
      el.style.display = !term || hay.includes(term) ? "" : "none";
    });

    // sembunyikan header grup bila seluruh anaknya tersembunyi
    root.querySelectorAll<HTMLElement>("[data-group]").forEach((g) => {
      const anyVisible = Array.from(
        g.querySelectorAll<HTMLElement>("[data-search]")
      ).some((el) => el.style.display !== "none");
      g.style.display = anyVisible ? "" : "none";
    });
  }, [q, scope]);

  return (
    <div className="card">
      <input
        ref={ref}
        className="input"
        type="search"
        inputMode="search"
        placeholder={placeholder}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
    </div>
  );
}
