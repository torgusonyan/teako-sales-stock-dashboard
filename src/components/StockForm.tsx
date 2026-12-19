"use client";

import { useState } from "react";
import type { Material } from "@/lib/types";
import { createMovement } from "@/app/(dashboard)/input-stok/actions";

export default function StockForm({ materials }: { materials: Material[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createMovement(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("stock-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="stock-form" action={onSubmit} className="panel max-w-2xl space-y-4 p-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <label className="space-y-1 md:col-span-2">
          <span className="text-sm">Material</span>
          <select name="id_material" className="input" required>
            <option value="">— Pilih material —</option>
            {materials.map((m) => (
              <option key={m.id_material} value={m.id_material}>
                {m.id_material} — {m.nama_material} ({m.satuan})
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-sm">Quantity Masuk</span>
          <input name="quantity_masuk" type="number" step="0.01" className="input" defaultValue={0} />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Quantity Keluar</span>
          <input name="quantity_keluar" type="number" step="0.01" className="input" defaultValue={0} />
        </label>
        <label className="space-y-1 md:col-span-2">
          <span className="text-sm">Keperluan / Tujuan</span>
          <input name="keperluan" className="input" placeholder="Gudang / Proyek A / ..." />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Tanggal Pembelian</span>
          <input name="tanggal_pembelian" type="date" className="input" />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Tanggal Pengiriman</span>
          <input name="tanggal_pengiriman" type="date" className="input" />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Tanggal Tiba</span>
          <input name="tanggal_tiba" type="date" className="input" />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Catatan</span>
          <input name="catatan" className="input" />
        </label>
      </div>

      <div className="flex items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={pending}>
          {pending ? "Menyimpan..." : "Simpan Mutasi"}
        </button>
        {msg && (
          <span className={msg.ok ? "text-green-600" : "text-red-600"}>{msg.text}</span>
        )}
      </div>
    </form>
  );
}
