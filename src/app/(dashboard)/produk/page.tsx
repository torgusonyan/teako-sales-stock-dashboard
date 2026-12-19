import PageHeader from "@/components/PageHeader";
import DeleteButton from "@/components/DeleteButton";
import { getProducts } from "@/lib/queries";
import { nextCode } from "@/lib/next-code";
import { formatIDR } from "@/lib/format";
import { createProduct, deleteProduct } from "./actions";

export const dynamic = "force-dynamic";

export default async function ProdukPage() {
  const products = await getProducts();
  const suggested = nextCode(
    "PRD",
    products.map((p) => p.id_product)
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Produk" showBack />

      <form action={createProduct} className="card grid grid-cols-1 gap-4">
        <label className="field">
          <span className="text-sm">ID Produk</span>
          <input
            name="id_product"
            className="input"
            defaultValue={suggested}
            required
          />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Saran otomatis: <b>{suggested}</b> (boleh diubah)
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Nama Produk</span>
          <input name="nama_produk" className="input" required />
        </label>
        <label className="field">
          <span className="text-sm">Tipe Produk</span>
          <input name="tipe_produk" className="input" placeholder="mis. Material Struktur" />
        </label>
        <label className="field">
          <span className="text-sm">Harga Modal (IDR)</span>
          <input name="harga_modal" type="number" step="0.01" className="input" defaultValue={0} />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Modal / HPP — untuk menghitung laba kotor.
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Harga Jual (IDR)</span>
          <input name="harga_jual" type="number" step="0.01" className="input" defaultValue={0} />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Harga jual standar — mengisi otomatis saat input penjualan.
          </span>
        </label>
        <button className="btn btn-primary w-full" type="submit">
          Tambah Produk
        </button>
      </form>

      <div className="space-y-3">
        {products.map((p) => (
          <div key={p.id_product} className="card flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">{p.nama_produk}</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                {p.id_product} · {p.tipe_produk ?? "-"}
              </div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                modal {formatIDR(p.harga_modal)} · jual {formatIDR(p.harga_jual)}
              </div>
            </div>
            <DeleteButton
              action={deleteProduct}
              id={p.id_product}
              idField="id_product"
              confirmText={`Hapus "${p.nama_produk}" beserta SELURUH riwayat penjualannya? Tindakan ini tidak bisa dibatalkan.`}
            />
          </div>
        ))}
        {products.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada produk.
          </div>
        )}
      </div>
    </div>
  );
}
