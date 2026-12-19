"use client";

import { useState } from "react";
import { createCategory } from "@/app/(dashboard)/kategori/actions";

export default function CategoryForm() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createCategory(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("cat-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="cat-form" action={onSubmit} className="card grid grid-cols-1 gap-4">
      <label className="field">
        <span className="text-sm">Prefix (2 huruf)</span>
        <input
          name="prefix"
          className="input uppercase"
          maxLength={2}
          placeholder="mis. MB"
          required
        />
        <span className="text-xs" style={{ color: "var(--muted)" }}>
          Dipakai sebagai awalan ID, mis. <b>MB</b>-01.
        </span>
      </label>
      <label className="field">
        <span className="text-sm">Nama Kategori</span>
        <input name="nama" className="input" placeholder="mis. Makanan Berat" required />
      </label>
      <label className="field">
        <span className="text-sm">Untuk</span>
        <select name="domain" className="input" required defaultValue="">
          <option value="" disabled>
            — Pilih —
          </option>
          <option value="produk">Produk (menu)</option>
          <option value="bahan">Bahan</option>
        </select>
      </label>
      <button className="btn btn-primary w-full" type="submit" disabled={pending}>
        {pending ? "Menyimpan..." : "Tambah Kategori"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
