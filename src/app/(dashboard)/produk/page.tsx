import PageHeader from "@/components/PageHeader";
import DeleteButton from "@/components/DeleteButton";
import ProductForm from "@/components/ProductForm";
import { getProducts, getCategories } from "@/lib/queries";
import { formatIDR } from "@/lib/format";
import { deleteProduct } from "./actions";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProdukPage() {
  const [products, categories] = await Promise.all([
    getProducts(),
    getCategories("produk"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Produk" showBack />

      <ProductForm categories={categories as Category[]} />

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
