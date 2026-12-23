"use client";

import { useState } from "react";
import type { Material } from "@/lib/types";
import { createAddon } from "@/app/(dashboard)/addon/actions";

export default function AddonForm({ materials }: { materials: Material[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createAddon(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("addon-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="addon-form" action={onSubmit} className="card space-y-3">
      <div className="text-sm font-semibold">Tambah Add-on</div>
      <label className="field">
        <span className="text-sm">Nama Add-on</span>
        <input name="nama" className="input" required placeholder="mis. Extra Telur" />
      </label>
      <label className="field">
        <span className="text-sm">Bahan Terkait (stok)</span>
        <select name="id_material" className="input" required defaultValue="">
          <option value="" disabled>— Pilih bahan —</option>
          {materials.map((m) => (
            <option key={m.id_material} value={m.id_material}>
              {m.id_material} — {m.nama_material} ({m.satuan})
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          <span className="text-sm">Harga Jual (IDR)</span>
          <input name="harga_jual" type="number" step="0.01" className="input" defaultValue={0} />
        </label>
        <label className="field">
          <span className="text-sm">Qty Bahan / Add-on</span>
          <input name="qty_used" type="number" step="0.0001" className="input" defaultValue={1} />
        </label>
      </div>
      <p className="text-xs" style={{ color: "var(--muted)" }}>
        Harga jual = yang dibayar pelanggan (omzet). Qty bahan dipotong dari stok via FIFO
        tiap 1 add-on.
      </p>
      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Tambah Add-on"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
