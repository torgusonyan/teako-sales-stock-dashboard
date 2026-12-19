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
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Kelola Produk</h1>

      <form action={createProduct} className="panel grid max-w-3xl grid-cols-1 gap-4 p-6 md:grid-cols-2">
        <label className="space-y-1">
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
        <label className="space-y-1">
          <span className="text-sm">Nama Produk</span>
          <input name="nama_produk" className="input" required />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Tipe Produk</span>
          <input name="tipe_produk" className="input" placeholder="mis. Material Struktur" />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Harga Modal (IDR)</span>
          <input name="harga_modal" type="number" step="0.01" className="input" defaultValue={0} />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Dipakai untuk menghitung laba kotor.
          </span>
        </label>
        <div className="md:col-span-2">
          <button className="btn btn-primary" type="submit">
            Tambah Produk
          </button>
        </div>
      </form>

      <div className="panel overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-brand text-white">
            <tr>
              <th className="th text-white">ID</th>
              <th className="th text-white">Nama Produk</th>
              <th className="th text-white">Tipe</th>
              <th className="th text-white">Harga Modal</th>
              <th className="th text-white">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id_product}>
                <td className="td font-mono">{p.id_product}</td>
                <td className="td">{p.nama_produk}</td>
                <td className="td">{p.tipe_produk ?? "-"}</td>
                <td className="td">{formatIDR(p.harga_modal)}</td>
                <td className="td">
                  <form action={deleteProduct}>
                    <input type="hidden" name="id_product" value={p.id_product} />
                    <button className="btn btn-ghost py-1 text-red-600" type="submit">
                      Hapus
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td className="td" colSpan={5}>
                  Belum ada produk.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
