import PageHeader from "@/components/PageHeader";
import ProductForm from "@/components/ProductForm";
import ResaleForm from "@/components/ResaleForm";
import ProductRow from "@/components/ProductRow";
import { getProducts, getCategories, getMaterials, getRecipes } from "@/lib/queries";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProdukPage() {
  const [products, categories, materials, recipes] = await Promise.all([
    getProducts(),
    getCategories("produk"),
    getMaterials(),
    getRecipes(),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Produk" showBack />

      <ProductForm categories={categories as Category[]} />
      <ResaleForm categories={categories as Category[]} />

      <div className="space-y-3">
        {products.map((p) => (
          <ProductRow
            key={p.id_product}
            p={p}
            materials={materials}
            recipes={recipes.filter((r) => r.id_product === p.id_product)}
          />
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
