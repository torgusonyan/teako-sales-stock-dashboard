"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { createSale } from "@/app/(dashboard)/input-penjualan/actions";

export default function SaleForm({ products }: { products: Product[] }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [harga, setHarga] = useState<number | "">("");

  function onPickProduct(e: React.ChangeEvent<HTMLSelectElement>) {
    const p = products.find((x) => x.id_product === e.target.value);
    // isi otomatis harga satuan dari harga jual standar produk
    setHarga(p && p.harga_jual > 0 ? Number(p.harga_jual) : "");
  }

  async function onSubmit(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await createSale(formData);
    setMsg({ ok: res.ok, text: res.message });
    setPending(false);
    if (res.ok) (document.getElementById("sale-form") as HTMLFormElement)?.reset();
  }

  return (
    <form id="sale-form" action={onSubmit} className="card space-y-4">
      <p className="soft px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
        Nomor penjualan dibuat otomatis (format <b>INV-YYYYMMDD-0001</b>, reset tiap hari).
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
          <input name="quantity" type="number" step="0.01" className="input" required />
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
            Terisi otomatis dari harga jual produk, bisa diubah.
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Diskon (IDR)</span>
          <input name="discount" type="number" step="0.01" className="input" defaultValue={0} />
        </label>
        <label className="field">
          <span className="text-sm">Tanggal Beli</span>
          <input name="tanggal_beli" type="date" className="input" required />
        </label>
        <label className="field">
          <span className="text-sm">Tipe Pembayaran</span>
          <select name="tipe_pembayaran" className="input" required>
            <option value="tunai">Tunai</option>
            <option value="kredit">Kredit</option>
            <option value="transfer">Transfer</option>
          </select>
        </label>
        <label className="field">
          <span className="text-sm">Bank Tujuan</span>
          <input name="bank_tujuan" className="input" placeholder="BCA / Mandiri / -" />
        </label>
      </div>

      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Menyimpan..." : "Simpan Penjualan"}
      </button>
      {msg && (
        <p className={`text-sm ${msg.ok ? "text-green-600" : "text-red-600"}`}>{msg.text}</p>
      )}
    </form>
  );
}
