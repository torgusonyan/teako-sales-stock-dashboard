"use client";

import { useMemo, useState } from "react";
import type { Product, Addon as AddonMaster } from "@/lib/types";
import { createSale } from "@/app/(dashboard)/input-penjualan/actions";
import { formatIDR } from "@/lib/format";

type AddonLine = { addon_id: string; addon_qty: number | ""; unit_price: number | "" };

export default function SaleForm({
  products,
  addonsMaster = [],
  isAdmin = false,
}: {
  products: Product[];
  addonsMaster?: AddonMaster[];
  isAdmin?: boolean;
}) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [harga, setHarga] = useState<number | "">("");
  const [qty, setQty] = useState<number | "">("");
  const [discount, setDiscount] = useState<number | "">(0);
  const [addons, setAddons] = useState<AddonLine[]>([]);
  const [kategori, setKategori] = useState<string>(""); // "" = semua
  const [selectedProduct, setSelectedProduct] = useState<string>("");

  // daftar kategori unik dari produk (prefix + nama tampilan)
  const categoryOptions = useMemo(() => {
    const map = new Map<string, string>();
    products.forEach((p) => {
      const key = p.kategori ?? "—";
      if (!map.has(key)) map.set(key, p.tipe_produk || key);
    });
    return Array.from(map, ([prefix, nama]) => ({ prefix, nama }));
  }, [products]);

  // produk yang tampil di dropdown sesuai filter kategori
  const visibleProducts = useMemo(
    () => (kategori ? products.filter((p) => (p.kategori ?? "—") === kategori) : products),
    [products, kategori]
  );

  function onPickProduct(e: React.ChangeEvent<HTMLSelectElement>) {
    const id = e.target.value;
    setSelectedProduct(id);
    const p = products.find((x) => x.id_product === id);
    setHarga(p && p.harga_jual > 0 ? Number(p.harga_jual) : "");
  }

  // ganti kategori -> reset produk bila tak cocok dgn kategori baru
  function onPickCategory(e: React.ChangeEvent<HTMLSelectElement>) {
    const kat = e.target.value;
    setKategori(kat);
    if (selectedProduct) {
      const p = products.find((x) => x.id_product === selectedProduct);
      if (kat && p && (p.kategori ?? "—") !== kat) {
        setSelectedProduct("");
        setHarga("");
      }
    }
  }

  const addonsRevenue = useMemo(
    () => addons.reduce((a, x) => a + Number(x.addon_qty || 0) * Number(x.unit_price || 0), 0),
    [addons]
  );

  const total = useMemo(() => {
    const q = Number(qty || 0);
    const h = Number(harga || 0);
    const d = Number(discount || 0);
    return Math.max(0, q * h - d) + addonsRevenue;
  }, [qty, harga, discount, addonsRevenue]);

  const addAddon = () =>
    setAddons((v) => [...v, { addon_id: "", addon_qty: 1, unit_price: "" }]);
  const removeAddon = (i: number) =>
    setAddons((v) => v.filter((_, idx) => idx !== i));
  const setAddon = (i: number, patch: Partial<AddonLine>) =>
    setAddons((v) => v.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));

  // pilih add-on dari master -> harga jual terisi otomatis (bisa diubah)
  function onPickAddon(i: number, addonId: string) {
    const m = addonsMaster.find((x) => x.id === addonId);
    setAddon(i, { addon_id: addonId, unit_price: m ? Number(m.harga_jual) : "" });
  }

  async function onSubmit(formData: FormData) {
    // validasi add-on: add-on wajib dipilih, qty ×N > 0
    const clean = addons.filter((a) => a.addon_id && Number(a.addon_qty) > 0);
    if (addons.some((a) => (a.addon_id && !(Number(a.addon_qty) > 0)) || (!a.addon_id && a.addon_qty !== 1))) {
      setMsg({ ok: false, text: "Add-on: pilih add-on & jumlah > 0 (atau hapus barisnya)." });
      return;
    }
    formData.set(
      "addons",
      JSON.stringify(
        clean.map((a) => ({
          addon_id: a.addon_id,
          addon_qty: Number(a.addon_qty),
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
      setSelectedProduct("");
      setKategori("");
    }
  }

  return (
    <form id="sale-form" action={onSubmit} className="card space-y-4">
      <p className="soft px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
        Nomor penjualan &amp; waktu dibuat otomatis oleh sistem (tidak bisa dimanipulasi kasir).
      </p>
      <div className="grid grid-cols-1 gap-4">
        <label className="field">
          <span className="text-sm">Kategori</span>
          <select className="input" value={kategori} onChange={onPickCategory}>
            <option value="">Semua Kategori</option>
            {categoryOptions.map((c) => (
              <option key={c.prefix} value={c.prefix}>
                {c.prefix} — {c.nama}
              </option>
            ))}
          </select>
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Filter tampilan saja — mempersempit daftar produk di bawah.
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Produk</span>
          <select
            name="id_product"
            className="input"
            required
            value={selectedProduct}
            onChange={onPickProduct}
          >
            <option value="">— Pilih produk —</option>
            {(() => {
              // kelompokkan produk (yang tampil) per kategori
              const groups = new Map<string, { label: string; items: typeof products }>();
              visibleProducts.forEach((p) => {
                const key = p.kategori ?? "—";
                const g = groups.get(key) ?? { label: p.tipe_produk || key, items: [] };
                g.items.push(p);
                groups.set(key, g);
              });
              return Array.from(groups.entries()).map(([key, g]) => (
                <optgroup key={key} label={`${key} — ${g.label}`}>
                  {g.items.map((p) => (
                    <option key={p.id_product} value={p.id_product}>
                      {p.id_product} — {p.nama_produk}
                    </option>
                  ))}
                </optgroup>
              ));
            })()}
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
            Pilih add-on; harga jual terisi otomatis &amp; stok bahannya berkurang via FIFO.
          </p>
          {addonsMaster.length === 0 && (
            <p className="soft px-3 py-2 text-xs" style={{ color: "var(--muted)" }}>
              Belum ada add-on. Buat dulu di <b>Kelola Add-on</b>.
            </p>
          )}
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
                value={a.addon_id}
                onChange={(e) => onPickAddon(i, e.target.value)}
              >
                <option value="">— Pilih add-on —</option>
                {addonsMaster.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama} — {formatIDR(m.harga_jual)}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <label className="field">
                  <span className="text-xs">Jumlah (×)</span>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    className="input"
                    value={a.addon_qty}
                    onChange={(e) => setAddon(i, { addon_qty: e.target.value === "" ? "" : Number(e.target.value) })}
                  />
                </label>
                <label className="field">
                  <span className="text-xs">Harga Jual Add-on (IDR)</span>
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
