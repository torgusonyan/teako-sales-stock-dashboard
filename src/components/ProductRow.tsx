"use client";

import { useState } from "react";
import type { Product, Material, Recipe } from "@/lib/types";
import { formatIDR } from "@/lib/format";
import { updateProduct, deleteProduct } from "@/app/(dashboard)/produk/actions";
import { addRecipeLine, removeRecipeLine } from "@/app/(dashboard)/produk/recipe-actions";

export default function ProductRow({
  p,
  materials,
  recipes,
}: {
  p: Product;
  materials: Material[];
  recipes: Recipe[];
}) {
  const [editing, setEditing] = useState(false);
  const [showRecipe, setShowRecipe] = useState(false);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const matName = (id: string) =>
    materials.find((m) => m.id_material === id)?.nama_material ?? id;
  const matUnit = (id: string) =>
    materials.find((m) => m.id_material === id)?.satuan ?? "";
  const matPrice = (id: string) =>
    Number(materials.find((m) => m.id_material === id)?.harga_satuan ?? 0);

  // HPP per porsi = Σ(qty_used × harga_satuan bahan). Sama dgn product_hpp() di DB.
  const hppPorsi = recipes.reduce(
    (a, r) => a + Number(r.qty_used) * matPrice(r.id_material),
    0
  );
  const margin = p.harga_jual - hppPorsi;

  async function onSave(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await updateProduct(formData);
    setPending(false);
    if (res.ok) setEditing(false);
    else setMsg(res.message);
  }

  async function onDelete() {
    if (!confirm(`Hapus "${p.nama_produk}" beserta SELURUH riwayat penjualannya?`)) return;
    setPending(true);
    const fd = new FormData();
    fd.set("id_product", p.id_product);
    await deleteProduct(fd);
    setPending(false);
  }

  async function onAddRecipe(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await addRecipeLine(formData);
    setPending(false);
    if (!res.ok) setMsg(res.message);
  }

  async function onRemoveRecipe(id: string) {
    setPending(true);
    const fd = new FormData();
    fd.set("id", id);
    await removeRecipeLine(fd);
    setPending(false);
  }

  return (
    <div className="card space-y-3">
      {/* ringkasan + aksi */}
      {!editing ? (
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold">{p.nama_produk}</div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {p.id_product} · {p.tipe_produk ?? "-"}
            </div>
            <div className="text-xs" style={{ color: p.harga_jual > 0 ? "var(--muted)" : "#ef4444" }}>
              jual {formatIDR(p.harga_jual)}
              {p.harga_jual <= 0 ? " — set harga jual!" : ""}
            </div>
            {recipes.length > 0 && (
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                HPP/porsi {formatIDR(hppPorsi)} · margin{" "}
                <span style={{ color: margin >= 0 ? "#16a34a" : "#ef4444" }}>
                  {formatIDR(margin)}
                </span>
              </div>
            )}
            {recipes.length === 0 && (
              <div className="mt-1 inline-block rounded-md px-2 py-0.5 text-[11px]"
                style={{ background: "rgba(245,197,66,0.18)", color: "#8a6d1a" }}>
                ⚠ belum ada resep — HPP dihitung 0
              </div>
            )}
            {recipes.length > 0 && hppPorsi === 0 && (
              <div className="mt-1 inline-block rounded-md px-2 py-0.5 text-[11px]"
                style={{ background: "rgba(245,197,66,0.18)", color: "#8a6d1a" }}>
                ⚠ HPP 0 — set harga satuan bahan di Kelola Bahan
              </div>
            )}
          </div>
          <div className="flex shrink-0 gap-2">
            <button className="btn btn-ghost px-3 py-2" onClick={() => setEditing(true)}>
              Ubah
            </button>
            <button className="btn btn-ghost px-3 py-2 text-red-600" onClick={onDelete} disabled={pending}>
              Hapus
            </button>
          </div>
        </div>
      ) : (
        <form action={onSave} className="space-y-3">
          <input type="hidden" name="id_product" value={p.id_product} />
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
          <div className="flex gap-2">
            <button type="submit" className="btn btn-primary flex-1" disabled={pending}>
              {pending ? "Menyimpan..." : "Simpan"}
            </button>
            <button type="button" className="btn btn-ghost px-4" onClick={() => setEditing(false)}>
              Batal
            </button>
          </div>
        </form>
      )}

      {/* toggle resep */}
      <button
        className="text-xs underline"
        style={{ color: "var(--muted)" }}
        onClick={() => setShowRecipe((v) => !v)}
      >
        {showRecipe ? "Sembunyikan resep (BOM)" : `Resep / BOM (${recipes.length} bahan)`}
      </button>

      {showRecipe && (
        <div className="soft space-y-2 p-3">
          <div className="text-xs font-semibold" style={{ color: "var(--muted)" }}>
            Bahan yang dipakai per 1 porsi. Penjualan akan mengurangi stok otomatis.
          </div>
          {recipes.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-sm">
              <span>
                {matName(r.id_material)} — <b>{r.qty_used}</b> {matUnit(r.id_material)}
              </span>
              <button
                className="text-red-600"
                onClick={() => onRemoveRecipe(r.id)}
                disabled={pending}
              >
                hapus
              </button>
            </div>
          ))}
          {recipes.length === 0 && (
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              Belum ada resep — produk ini tidak mengurangi stok saat terjual.
            </div>
          )}

          <form action={onAddRecipe} className="flex flex-wrap items-end gap-2 pt-1">
            <input type="hidden" name="id_product" value={p.id_product} />
            <select name="id_material" className="input flex-1" required defaultValue="">
              <option value="" disabled>
                — Pilih bahan —
              </option>
              {materials.map((m) => (
                <option key={m.id_material} value={m.id_material}>
                  {m.nama_material} ({m.satuan})
                </option>
              ))}
            </select>
            <input
              name="qty_used"
              type="number"
              step="0.0001"
              placeholder="qty"
              className="input w-24"
              required
            />
            <button type="submit" className="btn btn-primary px-4 py-2" disabled={pending}>
              Tambah
            </button>
          </form>
        </div>
      )}

      {msg && <p className="text-sm text-red-600">{msg}</p>}
    </div>
  );
}
