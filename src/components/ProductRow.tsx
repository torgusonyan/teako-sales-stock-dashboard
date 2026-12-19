"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { formatIDR } from "@/lib/format";
import { updateProduct, deleteProduct } from "@/app/(dashboard)/produk/actions";

export default function ProductRow({ p }: { p: Product }) {
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSave(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await updateProduct(formData);
    setPending(false);
    if (res.ok) {
      setEditing(false);
    } else {
      setMsg(res.message);
    }
  }

  async function onDelete() {
    if (!confirm(`Hapus "${p.nama_produk}" beserta SELURUH riwayat penjualannya?`)) return;
    setPending(true);
    const fd = new FormData();
    fd.set("id_product", p.id_product);
    await deleteProduct(fd);
    setPending(false);
  }

  if (!editing) {
    return (
      <div className="card flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">{p.nama_produk}</div>
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            {p.id_product} · {p.tipe_produk ?? "-"}
          </div>
          <div className="text-xs" style={{ color: p.harga_jual > 0 ? "var(--muted)" : "#ef4444" }}>
            modal {formatIDR(p.harga_modal)} · jual {formatIDR(p.harga_jual)}
            {p.harga_jual <= 0 ? " — set harga jual!" : ""}
          </div>
        </div>
        <div className="flex gap-2">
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
      <input type="hidden" name="id_product" value={p.id_product} />
      <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
        {p.id_product} · {p.tipe_produk ?? "-"}
      </div>
      <label className="field">
        <span className="text-sm">Nama Produk</span>
        <input name="nama_produk" className="input" defaultValue={p.nama_produk} required />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="field">
          <span className="text-sm">Harga Modal</span>
          <input name="harga_modal" type="number" step="0.01" className="input" defaultValue={p.harga_modal} />
        </label>
        <label className="field">
          <span className="text-sm">Harga Jual</span>
          <input name="harga_jual" type="number" step="0.01" className="input" defaultValue={p.harga_jual} />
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
