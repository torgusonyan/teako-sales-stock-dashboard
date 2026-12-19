"use client";

import { useMemo, useState } from "react";
import type { Product } from "@/lib/types";
import { createSale } from "@/app/(dashboard)/input-penjualan/actions";
import { formatIDR } from "@/lib/format";

export default function SaleForm({
  products,
  isAdmin = false,
}: {
  products: Product[];
  isAdmin?: boolean;
}) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [harga, setHarga] = useState<number | "">("");
  const [qty, setQty] = useState<number | "">("");
  const [discount, setDiscount] = useState<number | "">(0);

  function onPickProduct(e: React.ChangeEvent<HTMLSelectElement>) {
    const p = products.find((x) => x.id_product === e.target.value);
    setHarga(p && p.harga_jual > 0 ? Number(p.harga_jual) : "");
  }

  const total = useMemo(() => {
    const q = Number(qty || 0);
    const h = Number(harga || 0);
    const d = Number(discount || 0);
    return Math.max(0, q * h - d);
  }, [qty, harga, discount]);

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createSale(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) {
      (document.getElementById("sale-form") as HTMLFormElement)?.reset();
      setHarga("");
      setQty("");
      setDiscount(0);
    }
  }

  return (
    <form id="sale-form" action={onSubmit} className="card space-y-4">
      <p className="soft px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
        Nomor penjualan &amp; waktu dibuat otomatis oleh sistem (tidak bisa dimanipulasi kasir).
      </p>
      <div className="grid grid-cols-1 gap-4">
        <label className="field">
          <span className="text-sm">Produk</span>
          <select name="id_product" className="input" required onChange={onPickProduct}>
            <option value="">— Pilih produk —</option>
            {products.map((p) => (
              <option key={p.id_product} value={p.id_product}>
                {p.id_product} — {p.nama_produk}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="text-sm">Quantity</span>
          <input
            name="quantity"
            type="number"
            step="0.01"
            className="input"
            required
            value={qty}
            onChange={(e) => setQty(e.target.value === "" ? "" : Number(e.target.value))}
          />
        </label>
        <label className="field">
          <span className="text-sm">Harga Satuan (IDR)</span>
          <input
            name="harga_satuan"
            type="number"
            step="0.01"
            className="input"
            required
            value={harga}
            onChange={(e) => setHarga(e.target.value === "" ? "" : Number(e.target.value))}
          />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Terisi otomatis dari harga jual produk, bisa diubah (promo/penyesuaian).
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Diskon (IDR)</span>
          <input
            name="discount"
            type="number"
            step="0.01"
            className="input"
            value={discount}
            onChange={(e) => setDiscount(e.target.value === "" ? "" : Number(e.target.value))}
          />
        </label>

        {/* total otomatis */}
        <div className="soft flex items-center justify-between px-4 py-3">
          <span className="text-sm" style={{ color: "var(--muted)" }}>
            Total
          </span>
          <span className="text-lg font-semibold">{formatIDR(total)}</span>
        </div>

        <label className="field">
          <span className="text-sm">Tipe Pembayaran</span>
          <select name="tipe_pembayaran" className="input" required defaultValue="tunai">
            <option value="tunai">Tunai</option>
            <option value="qris">QRIS</option>
          </select>
        </label>
        <label className="field">
          <span className="text-sm">Remarks</span>
          <input
            name="remarks"
            className="input"
            placeholder="opsional — mis. Staff meal / Return / Complimentary"
          />
        </label>

        {/* tanggal hanya untuk admin (koreksi), kasir pakai waktu server */}
        {isAdmin ? (
          <label className="field">
            <span className="text-sm">Tanggal &amp; Waktu (opsional, admin)</span>
            <input name="tanggal_beli" type="datetime-local" className="input" />
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Kosongkan untuk pakai waktu sekarang. Diisi hanya untuk koreksi.
            </span>
          </label>
        ) : (
          <div className="soft px-4 py-3 text-xs" style={{ color: "var(--muted)" }}>
            Tanggal &amp; waktu transaksi diambil otomatis dari waktu server.
          </div>
        )}
      </div>

      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan Penjualan"}
      </button>
      {msg && <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>}
    </form>
  );
}
