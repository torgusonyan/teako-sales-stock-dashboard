"use client";

import { useState } from "react";
import type { Material } from "@/lib/types";
import { correctStock } from "@/app/(dashboard)/log-stok/actions";

export default function CorrectStockForm({ materials }: { materials: Material[] }) {
  const [arah, setArah] = useState<"in" | "out">("out");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await correctStock(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("koreksi-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="koreksi-form" action={onSubmit} className="card space-y-4">
      <p className="soft px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
        Koreksi untuk salah input, susut/rusak, atau hasil opname. Riwayat lama tidak
        diubah — koreksi dicatat sebagai mutasi baru + audit.
      </p>
      <label className="field">
        <span className="text-sm">Bahan</span>
        <select name="id_material" className="input" required defaultValue="">
          <option value="" disabled>— Pilih bahan —</option>
          {materials.map((m) => (
            <option key={m.id_material} value={m.id_material}>
              {m.id_material} — {m.nama_material} ({m.satuan})
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="text-sm">Arah Koreksi</span>
        <select
          name="arah"
          className="input"
          value={arah}
          onChange={(e) => setArah(e.target.value as "in" | "out")}
        >
          <option value="out">Kurangi stok (−) — susut/rusak/salah lebih</option>
          <option value="in">Tambah stok (+) — salah kurang/temuan</option>
        </select>
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          <span className="text-sm">Jumlah</span>
          <input name="qty" type="number" step="0.0001" className="input" required defaultValue={0} />
        </label>
        {arah === "in" && (
          <label className="field">
            <span className="text-sm">Harga Beli / Satuan (opsional)</span>
            <input name="unit_cost" type="number" step="0.01" className="input" defaultValue={0} />
          </label>
        )}
      </div>
      <label className="field">
        <span className="text-sm">Alasan</span>
        <input name="alasan" className="input" placeholder="mis. Opname selisih / rusak / salah input" />
      </label>
      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan Koreksi"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
