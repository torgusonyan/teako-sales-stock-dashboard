"use client";

import { useState } from "react";
import type { Material, Category } from "@/lib/types";
import { formatIDR, formatNumber } from "@/lib/format";
import { updateMaterial, deleteMaterial } from "@/app/(dashboard)/material/actions";

export default function MaterialRow({ m, categories = [] }: { m: Material; categories?: Category[] }) {
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSave(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await updateMaterial(formData);
    setPending(false);
    if (res.ok) setEditing(false);
    else setMsg(res.message);
  }

  async function onDelete() {
    if (!confirm(`Hapus "${m.nama_material}" beserta SELURUH riwayat mutasi stoknya?`)) return;
    setPending(true);
    const fd = new FormData();
    fd.set("id_material", m.id_material);
    await deleteMaterial(fd);
    setPending(false);
  }

  if (!editing) {
    return (
      <div className="card flex items-center justify-between">
        <div className="min-w-0">
          <div className="text-sm font-semibold">{m.nama_material}</div>
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            {m.id_material} · {m.tipe_material ?? "-"} · {m.satuan ?? "-"} · {formatIDR(m.harga_satuan)}
          </div>
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            min {formatNumber(m.stok_minimum)} · {m.lokasi_penyimpanan ?? "-"}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <button className="btn btn-ghost px-4 py-2" onClick={() => setEditing(true)}>
            Ubah
          </button>
          <button className="btn btn-ghost px-4 py-2 text-red-600" onClick={onDelete} disabled={pending}>
            Hapus
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={onSave} className="card space-y-3">
      <input type="hidden" name="id_material" value={m.id_material} />
      <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
        {m.id_material} · {m.tipe_material ?? "-"}
      </div>
      <label className="field">
        <span className="text-sm">Nama Bahan</span>
        <input name="nama_material" className="input" defaultValue={m.nama_material} required />
      </label>
      {categories.length > 0 && (
        <label className="field">
          <span className="text-sm">Pindahkan ke Kategori</span>
          <select name="kategori" className="input" defaultValue={m.kategori ?? ""}>
            {categories.map((c) => (
              <option key={c.prefix} value={c.prefix}>
                {c.prefix} — {c.nama}
              </option>
            ))}
          </select>
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            ID bahan ({m.id_material}) tetap — hanya kategori yang berubah.
          </span>
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          <span className="text-sm">Satuan</span>
          <input name="satuan" className="input" defaultValue={m.satuan ?? ""} />
        </label>
        <label className="field">
          <span className="text-sm">Harga Beli Standar / Acuan</span>
          <input name="harga_satuan" type="number" step="0.01" className="input" defaultValue={m.harga_satuan} />
        </label>
        <label className="field">
          <span className="text-sm">Stok Minimum</span>
          <input name="stok_minimum" type="number" step="0.01" className="input" defaultValue={m.stok_minimum} />
        </label>
        <label className="field">
          <span className="text-sm">Lokasi</span>
          <input name="lokasi_penyimpanan" className="input" defaultValue={m.lokasi_penyimpanan ?? ""} />
        </label>
      </div>
      {msg && <p className="text-sm text-red-600">{msg}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn btn-primary flex-1" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan"}
        </button>
        <button type="button" className="btn btn-ghost px-4" onClick={() => setEditing(false)}>
          Batal
        </button>
      </div>
    </form>
  );
}
