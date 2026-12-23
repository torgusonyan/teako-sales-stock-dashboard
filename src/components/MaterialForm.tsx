"use client";

import { useState } from "react";
import type { Category } from "@/lib/types";
import { createMaterial } from "@/app/(dashboard)/material/actions";

export default function MaterialForm({ categories }: { categories: Category[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createMaterial(formData);
    setMsg(res ? { ok: res.ok, text: res.message } : { ok: true, text: "Tersimpan." });
    setPending(false);
    if (res?.ok) (document.getElementById("material-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="material-form" action={onSubmit} className="card grid grid-cols-1 gap-4">
      <label className="field">
        <span className="text-sm">Kategori Bahan</span>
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
          ID bahan dibuat otomatis: <b>&lt;KATEGORI&gt;-01</b>, -02, dst.
        </span>
      </label>

      <label className="field">
        <span className="text-sm">Nama Bahan</span>
        <input name="nama_material" className="input" required />
      </label>
      <label className="field">
        <span className="text-sm">Satuan</span>
        <input name="satuan" className="input" placeholder="kg / liter / pcs / botol" />
      </label>
      <label className="field">
        <span className="text-sm">Harga Beli Standar / Acuan (IDR)</span>
        <input name="harga_satuan" type="number" step="0.01" className="input" defaultValue={0} />
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Hanya acuan &amp; cadangan. HPP sebenarnya memakai harga per-batch (FIFO) dari Input Stok.
        </span>
      </label>
      <label className="field">
        <span className="text-sm">Stok Minimum</span>
        <input name="stok_minimum" type="number" step="0.01" className="input" defaultValue={0} />
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Batas untuk status &quot;menipis&quot;.
        </span>
      </label>
      <label className="field">
        <span className="text-sm">Lokasi Penyimpanan</span>
        <input name="lokasi_penyimpanan" className="input" placeholder="mis. Gudang - Rak A1" />
      </label>

      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Tambah Bahan"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
