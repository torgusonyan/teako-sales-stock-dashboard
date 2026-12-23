"use client";

import { useState } from "react";
import type { Sale, Product } from "@/lib/types";
import { formatIDR, formatNumber, formatDateTime } from "@/lib/format";
import { updateSale, deleteSale } from "@/app/(dashboard)/log-penjualan/actions";

export default function SaleLogRow({
  s,
  products,
  canEdit,
  isAdmin,
  hasAddon,
  estimated,
  unallocated,
}: {
  s: Sale;
  products: Product[];
  canEdit: boolean;
  isAdmin: boolean;
  hasAddon: boolean;
  estimated: boolean;
  unallocated: number;
}) {
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const nameOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.nama_produk ?? "-";
  const omzet = Number(s.total) + Number(s.addons_total ?? 0);
  const margin = omzet - Number(s.hpp_snapshot ?? 0);

  async function onSave(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await updateSale(formData);
    setPending(false);
    if (res.ok) setEditing(false);
    else setMsg(res.message);
  }

  async function onDelete() {
    if (
      !confirm(
        `Hapus penjualan ${s.nomor_penjualan ?? ""}?\nStok & biaya (HPP) akan dikembalikan. Tindakan ini tercatat di audit.`
      )
    )
      return;
    setPending(true);
    const fd = new FormData();
    fd.set("id", s.id);
    const res = await deleteSale(fd);
    setPending(false);
    if (!res.ok) setMsg(res.message);
  }

  if (editing) {
    return (
      <form action={onSave} className="card space-y-3">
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
          <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>
            Batal
          </button>
        </div>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
      </form>
    );
  }

  return (
    <div className="card space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">
          {nameOf(s.id_product)}
          {estimated && (
            <span
              className="ml-2 rounded-md px-2 py-0.5 text-[11px] align-middle"
              style={{ background: "rgba(245,197,66,0.18)", color: "#8a6d1a" }}
              title={`HPP estimasi — stok batch kurang${unallocated ? ` (${formatNumber(unallocated)} unit)` : ""}`}
            >
              ⚠ est.
            </span>
          )}
        </span>
        <span className="text-sm font-semibold">{formatIDR(omzet)}</span>
      </div>
      <div className="text-xs" style={{ color: "var(--muted)" }}>
        {s.nomor_penjualan ?? "-"}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
        <span>Qty: {formatNumber(s.quantity)}</span>
        {Number(s.addons_total ?? 0) > 0 && <span>Add-on: {formatIDR(Number(s.addons_total))}</span>}
        <span>HPP: {formatIDR(Number(s.hpp_snapshot ?? 0))}</span>
        <span>
          Margin: <span style={{ color: margin >= 0 ? "#16a34a" : "#ef4444" }}>{formatIDR(margin)}</span>
        </span>
        <span className="capitalize">{s.tipe_pembayaran}{s.remarks ? ` · ${s.remarks}` : ""}</span>
        <span style={{ color: "var(--muted)" }}>{formatDateTime(s.tanggal_beli)}</span>
      </div>

      {canEdit && (
        <div className="flex gap-2 pt-2">
          {hasAddon ? (
            <span className="text-[11px]" style={{ color: "var(--muted)" }}>
              Ada add-on — untuk koreksi, hapus &amp; input ulang.
            </span>
          ) : (
            <button className="btn btn-ghost px-3 py-1 text-sm" onClick={() => setEditing(true)}>
              Ubah
            </button>
          )}
          <button
            className="btn btn-ghost px-3 py-1 text-sm text-red-600"
            onClick={onDelete}
            disabled={pending}
          >
            Hapus
          </button>
        </div>
      )}
      {msg && <p className="text-sm text-red-600">{msg}</p>}
    </div>
  );
}
