"use client";

import { useMemo, useState } from "react";
import type { Product, Material } from "@/lib/types";
import { createSale } from "@/app/(dashboard)/input-penjualan/actions";
import { formatIDR } from "@/lib/format";

type Addon = { id_material: string; qty: number | ""; unit_price: number | "" };

export default function SaleForm({
  products,
  materials = [],
  isAdmin = false,
}: {
  products: Product[];
  materials?: Material[];
  isAdmin?: boolean;
}) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [harga, setHarga] = useState<number | "">("");
  const [qty, setQty] = useState<number | "">("");
  const [discount, setDiscount] = useState<number | "">(0);
  const [addons, setAddons] = useState<Addon[]>([]);

  function onPickProduct(e: React.ChangeEvent<HTMLSelectElement>) {
    const p = products.find((x) => x.id_product === e.target.value);
    setHarga(p && p.harga_jual > 0 ? Number(p.harga_jual) : "");
  }

  const unitOf = (id: string) =>
    materials.find((m) => m.id_material === id)?.satuan ?? "";

  const addonsRevenue = useMemo(
    () => addons.reduce((a, x) => a + Number(x.qty || 0) * Number(x.unit_price || 0), 0),
    [addons]
  );

  const total = useMemo(() => {
    const q = Number(qty || 0);
    const h = Number(harga || 0);
    const d = Number(discount || 0);
    return Math.max(0, q * h - d) + addonsRevenue;
  }, [qty, harga, discount, addonsRevenue]);

  const addAddon = () =>
    setAddons((v) => [...v, { id_material: "", qty: "", unit_price: "" }]);
  const removeAddon = (i: number) =>
    setAddons((v) => v.filter((_, idx) => idx !== i));
  const setAddon = (i: number, patch: Partial<Addon>) =>
    setAddons((v) => v.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));

  async function onSubmit(formData: FormData) {
    // validasi add-on: bahan wajib dipilih, qty > 0
    const clean = addons.filter((a) => a.id_material && Number(a.qty) > 0);
    if (addons.some((a) => (a.id_material && !(Number(a.qty) > 0)) || (!a.id_material && (a.qty || a.unit_price)))) {
      setMsg({ ok: false, text: "Add-on: pilih bahan & isi qty > 0 (atau hapus barisnya)." });
      return;
    }
    formData.set(
      "addons",
      JSON.stringify(
        clean.map((a) => ({
          id_material: a.id_material,
          qty: Number(a.qty),
          unit_price: Number(a.unit_price || 0),
        }))
      )
    );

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
      setAddons([]);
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

        {/* Add-on: ekstra opsional, terhubung ke bahan stok (bukan free-text) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Add-on (opsional)</span>
            <button type="button" className="btn btn-ghost px-3 py-1 text-sm" onClick={addAddon}>
              + Tambah
            </button>
          </div>
          <p className="text-xs" style={{ color: "var(--muted)" }}>
            Ekstra yang mengurangi stok bahan &amp; menambah omzet. Qty dalam satuan dasar bahan.
          </p>
          {addons.map((a, i) => (
            <div key={i} className="soft space-y-2 p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">Add-on #{i + 1}</span>
                <button type="button" className="text-xs text-red-600" onClick={() => removeAddon(i)}>
                  hapus
                </button>
              </div>
              <select
                className="input"
                value={a.id_material}
                onChange={(e) => setAddon(i, { id_material: e.target.value })}
              >
                <option value="">— Pilih bahan —</option>
                {materials.map((m) => (
                  <option key={m.id_material} value={m.id_material}>
                    {m.id_material} — {m.nama_material} ({m.satuan})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="field">
                  <span className="text-xs">Qty ({unitOf(a.id_material) || "satuan"})</span>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={a.qty}
                    onChange={(e) => setAddon(i, { qty: e.target.value === "" ? "" : Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  <span className="text-xs">Harga Add-on (IDR)</span>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={a.unit_price}
                    onChange={(e) => setAddon(i, { unit_price: e.target.value === "" ? "" : Number(e.target.value) })}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>

        {/* total otomatis (termasuk add-on) */}
        <div className="soft flex items-center justify-between px-4 py-3">
          <span className="text-sm" style={{ color: "var(--muted)" }}>
            Total {addonsRevenue > 0 ? "(incl. add-on)" : ""}
          </span>
          <span className="text-lg font-semibold">{formatIDR(total)}</span>
        </div>

        <input type="hidden" name="addons" value="" />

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
