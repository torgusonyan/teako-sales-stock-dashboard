"use client";

import { useState } from "react";
import type { Sale, Product } from "@/lib/types";
import { updateSale, deleteSale } from "@/app/(dashboard)/log-penjualan/actions";

export default function SaleRowActions({
  s,
  products,
  isAdmin,
  hasAddon,
}: {
  s: Sale;
  products: Product[];
  isAdmin: boolean;
  hasAddon: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSave(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await updateSale(formData);
    setPending(false);
    if (res.ok) setOpen(false);
    else setMsg(res.message);
  }

  async function onDelete() {
    if (!confirm(`Hapus penjualan ${s.nomor_penjualan ?? ""}? Stok & HPP dikembalikan. Tercatat di audit.`))
      return;
    setPending(true);
    const fd = new FormData();
    fd.set("id", s.id);
    const res = await deleteSale(fd);
    setPending(false);
    if (!res.ok) setMsg(res.message);
  }

  return (
    <div className="flex items-center gap-2">
      {hasAddon ? (
        <span className="text-[11px]" style={{ color: "var(--muted)" }} title="Ada add-on: hapus & input ulang">
          add-on
        </span>
      ) : (
        <button className="text-xs underline" onClick={() => setOpen(true)}>
          Ubah
        </button>
      )}
      <button className="text-xs text-red-600 underline" onClick={onDelete} disabled={pending}>
        Hapus
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.5)" }}
          onClick={() => setOpen(false)}
        >
          <form
            action={onSave}
            onClick={(e) => e.stopPropagation()}
            className="card w-full max-w-md space-y-3"
          >
            <input type="hidden" name="id" value={s.id} />
            <div className="text-sm font-semibold">Ubah {s.nomor_penjualan ?? "penjualan"}</div>
            <label className="field">
              <span className="text-sm">Produk</span>
              <select name="id_product" className="input" defaultValue={s.id_product ?? ""}>
                {products.map((p) => (
                  <option key={p.id_product} value={p.id_product}>
                    {p.id_product} — {p.nama_produk}
                  </option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">
                <span className="text-sm">Qty</span>
                <input name="quantity" type="number" step="0.01" className="input" defaultValue={s.quantity} />
              </label>
              <label className="field">
                <span className="text-sm">Harga Satuan</span>
                <input name="harga_satuan" type="number" step="0.01" className="input" defaultValue={s.harga_satuan} />
              </label>
              <label className="field">
                <span className="text-sm">Diskon</span>
                <input name="discount" type="number" step="0.01" className="input" defaultValue={s.discount} />
              </label>
              <label className="field">
                <span className="text-sm">Bayar</span>
                <select name="tipe_pembayaran" className="input" defaultValue={s.tipe_pembayaran}>
                  <option value="tunai">Tunai</option>
                  <option value="qris">QRIS</option>
                </select>
              </label>
            </div>
            <label className="field">
              <span className="text-sm">Remarks</span>
              <input name="remarks" className="input" defaultValue={s.remarks ?? ""} />
            </label>
            {isAdmin && (
              <label className="field">
                <span className="text-sm">Tanggal &amp; Waktu (admin)</span>
                <input name="tanggal_beli" type="datetime-local" className="input" />
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  Kosongkan untuk biarkan tanggal lama.
                </span>
              </label>
            )}
            <div className="flex gap-2">
              <button className="btn btn-primary flex-1" type="submit" disabled={pending}>
                {pending ? "..." : "Simpan"}
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => setOpen(false)}>
                Batal
              </button>
            </div>
            {msg && <p className="text-sm text-red-600">{msg}</p>}
          </form>
        </div>
      )}
      {msg && !open && <span className="text-[11px] text-red-600">{msg}</span>}
    </div>
  );
}
