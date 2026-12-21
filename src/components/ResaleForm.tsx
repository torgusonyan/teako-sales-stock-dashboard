"use client";

import { useState } from "react";
import type { Category } from "@/lib/types";
import { createResaleItem } from "@/app/(dashboard)/produk/actions";

export default function ResaleForm({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createResaleItem(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("resale-form") as HTMLFormElement)?.reset();
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        className="flex w-full items-center justify-between text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="text-sm">+ Barang Resale (jual = beli, 1:1)</span>
        <span style={{ color: "var(--muted)" }}>{open ? "−" : "+"}</span>
      </button>

      {open && (
        <form id="resale-form" action={onSubmit} className="space-y-3">
          <p className="soft px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
            Untuk barang dibeli &amp; dijual apa adanya (mis. Golda, Sprite, es krim).
            Sistem membuat <b>produk</b> + <b>stok (RS-xx)</b> + <b>resep 1:1</b> sekaligus,
            jadi menjual 1 otomatis mengurangi 1 stok.
          </p>
          <label className="field">
            <span className="text-sm">Nama Barang</span>
            <input name="nama" className="input" required placeholder="mis. Golda" />
          </label>
          <label className="field">
            <span className="text-sm">Kategori Produk</span>
            <select name="kat_produk" className="input" required defaultValue="">
              <option value="" disabled>— Pilih kategori produk —</option>
              {categories.map((c) => (
                <option key={c.prefix} value={c.prefix}>
                  {c.prefix} — {c.nama}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="field">
              <span className="text-sm">Harga Beli (IDR)</span>
              <input name="harga_beli" type="number" step="0.01" className="input" defaultValue={0} />
            </label>
            <label className="field">
              <span className="text-sm">Harga Jual (IDR)</span>
              <input name="harga_jual" type="number" step="0.01" className="input" defaultValue={0} />
            </label>
            <label className="field">
              <span className="text-sm">Satuan</span>
              <input name="satuan" className="input" defaultValue="pcs" />
            </label>
            <label className="field">
              <span className="text-sm">Stok Minimum</span>
              <input name="stok_minimum" type="number" step="0.01" className="input" defaultValue={0} />
            </label>
          </div>
          <label className="field">
            <span className="text-sm">Lokasi Penyimpanan</span>
            <input name="lokasi" className="input" placeholder="mis. Kulkas / Rak C1" />
          </label>
          <button className="btn btn-primary w-full" type="submit" disabled={pending}>
            {pending ? "Membuat..." : "Buat Barang Resale"}
          </button>
          {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
        </form>
      )}
    </div>
  );
}
