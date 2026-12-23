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
    <form id="stock-form" action={onSubmit} className="card space-y-4">
      <div className="grid grid-cols-1 gap-4">
        <label className="field">
          <span className="text-sm">Bahan</span>
          <select name="id_material" className="input" required>
            <option value="">— Pilih bahan —</option>
            {materials.map((m) => (
              <option key={m.id_material} value={m.id_material}>
                {m.id_material} — {m.nama_material} ({m.satuan})
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="text-sm">Quantity Masuk</span>
          <input name="quantity_masuk" type="number" step="0.01" className="input" defaultValue={0} required />
        </label>
        <label className="field">
          <span className="text-sm">Harga Beli per Satuan (batch ini)</span>
          <input name="unit_cost" type="number" step="0.01" className="input" defaultValue={0} />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Harga beli batch ini untuk perhitungan HPP FIFO. Kosong/0 → pakai Harga Satuan bahan saat ini.
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Keperluan / Sumber</span>
          <input
            name="keperluan"
            className="input"
            placeholder="mis. Belanja pasar / Supplier / Gudang - Rak A1"
          />
        </label>
        <label className="field">
          <span className="text-sm">Tanggal Pembelian</span>
          <input name="tanggal_pembelian" type="date" className="input" />
        </label>
        <label className="field">
          <span className="text-sm">Tanggal Pengiriman</span>
          <input name="tanggal_pengiriman" type="date" className="input" />
        </label>
        <label className="field">
          <span className="text-sm">Tanggal Tiba</span>
          <input name="tanggal_tiba" type="date" className="input" />
        </label>
        <label className="field">
          <span className="text-sm">Catatan</span>
          <input name="catatan" className="input" />
        </label>
      </div>

      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan Mutasi"}
      </button>
      {msg && (
        <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>
      )}
    </form>
  );
}
