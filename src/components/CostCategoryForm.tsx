"use client";

import { useState } from "react";
import { createCostCategory } from "@/app/(dashboard)/biaya/actions";

export default function CostCategoryForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createCostCategory(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("cost-cat-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="cost-cat-form" action={onSubmit} className="card grid grid-cols-1 gap-4">
      <label className="field">
        <span className="text-sm">Nama Biaya</span>
        <input name="nama" className="input" placeholder="mis. Internet / Gas" required />
      </label>
      <label className="field">
        <span className="text-sm">Tipe / Frekuensi</span>
        <select name="tipe" className="input" defaultValue="bulanan">
          <option value="harian">Harian</option>
          <option value="mingguan">Mingguan</option>
          <option value="bulanan">Bulanan</option>
          <option value="tahunan">Tahunan</option>
          <option value="sekali">Sekali</option>
        </select>
      </label>
      <label className="field">
        <span className="text-sm">Nominal Default (IDR)</span>
        <input name="default_nominal" type="number" step="0.01" className="input" defaultValue={0} />
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Terisi otomatis saat input biaya (bisa diubah).
        </span>
      </label>
      <label className="field">
        <span className="text-sm">Catatan</span>
        <input name="catatan" className="input" placeholder="opsional" />
      </label>
      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Tambah Kategori Biaya"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
