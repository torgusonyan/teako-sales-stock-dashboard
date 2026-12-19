"use client";

import { useState } from "react";
import type { CostCategory } from "@/lib/types";
import { createOperationalCost } from "@/app/(dashboard)/input-biaya/actions";

export default function CostForm({ categories }: { categories: CostCategory[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [nama, setNama] = useState("");
  const [nominal, setNominal] = useState<number | "">("");

  function onPick(e: React.ChangeEvent<HTMLSelectElement>) {
    const c = categories.find((x) => x.id === e.target.value);
    if (c) {
      setNama(c.nama);
      setNominal(c.default_nominal > 0 ? Number(c.default_nominal) : "");
    }
  }

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createOperationalCost(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) {
      (document.getElementById("cost-form") as HTMLFormElement)?.reset();
      setNama("");
      setNominal("");
    }
  }

  return (
    <form id="cost-form" action={onSubmit} className="card grid grid-cols-1 gap-4">
      <label className="field">
        <span className="text-sm">Kategori Biaya</span>
        <select name="category_id" className="input" onChange={onPick} defaultValue="">
          <option value="">— Pilih kategori (opsional) —</option>
          {categories
            .filter((c) => c.aktif)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.nama}
              </option>
            ))}
        </select>
      </label>
      <label className="field">
        <span className="text-sm">Nama Biaya</span>
        <input
          name="nama_biaya"
          className="input"
          required
          value={nama}
          onChange={(e) => setNama(e.target.value)}
        />
      </label>
      <label className="field">
        <span className="text-sm">Nominal (IDR)</span>
        <input
          name="nominal"
          type="number"
          step="0.01"
          className="input"
          required
          value={nominal}
          onChange={(e) => setNominal(e.target.value === "" ? "" : Number(e.target.value))}
        />
      </label>
      <label className="field">
        <span className="text-sm">Tipe Pembayaran</span>
        <select name="tipe_pembayaran" className="input" defaultValue="tunai">
          <option value="tunai">Tunai</option>
          <option value="qris">QRIS</option>
        </select>
      </label>
      <label className="field">
        <span className="text-sm">Keterangan</span>
        <input name="keterangan" className="input" placeholder="opsional" />
      </label>
      <label className="field">
        <span className="text-sm">Catatan</span>
        <input name="catatan" className="input" placeholder="opsional" />
      </label>
      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan Biaya"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
