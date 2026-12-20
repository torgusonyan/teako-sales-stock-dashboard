"use client";

import { useState } from "react";
import type { Category } from "@/lib/types";
import { createProduct } from "@/app/(dashboard)/produk/actions";

export default function ProductForm({ categories }: { categories: Category[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createProduct(formData);
    setMsg(res ? { ok: res.ok, text: res.message } : { ok: true, text: "Tersimpan." });
    setPending(false);
    if (res?.ok) (document.getElementById("product-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="product-form" action={onSubmit} className="card grid grid-cols-1 gap-4">
      <label className="field">
        <span className="text-sm">Kategori Produk</span>
        <select name="kategori" className="input" required defaultValue="">
          <option value="" disabled>
            — Pilih kategori —
          </option>
          {categories.map((c) => (
            <option key={c.prefix} value={c.prefix}>
              {c.prefix} — {c.nama}
            </option>
          ))}
        </select>
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          ID produk dibuat otomatis: <b>&lt;KATEGORI&gt;-01</b>, -02, dst.
        </span>
      </label>

      <label className="field">
        <span className="text-sm">Nama Produk</span>
        <input name="nama_produk" className="input" required />
      </label>
      <label className="field">
        <span className="text-sm">Harga Modal (IDR) — opsional</span>
        <input name="harga_modal" type="number" step="0.01" className="input" defaultValue={0} />
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Catatan saja. HPP &amp; laba kotor kini dihitung dari <b>resep × harga bahan</b>.
        </span>
      </label>
      <label className="field">
        <span className="text-sm">Harga Jual (IDR)</span>
        <input name="harga_jual" type="number" step="0.01" className="input" defaultValue={0} />
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Harga jual standar — mengisi otomatis saat input penjualan.
        </span>
      </label>

      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Tambah Produk"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
