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

      {(() => {
        const cats = categories as Category[];
        const nameOf = (prefix: string | null) =>
          cats.find((c) => c.prefix === prefix)?.nama ?? prefix ?? "Tanpa Kategori";

        // urutan grup mengikuti urutan kategori; produk tanpa kategori di akhir
        const groupKeys = [
          ...cats.map((c) => c.prefix),
          ...Array.from(new Set(products.map((p) => p.kategori).filter((k) => !cats.some((c) => c.prefix === k)))),
        ];
        const seen = new Set<string | null>();

        return (
          <div className="space-y-5">
            {groupKeys.map((key) => {
              if (seen.has(key)) return null;
              seen.add(key);
              const group = products.filter((p) => p.kategori === key);
              if (group.length === 0) return null;
              return (
                <div key={key ?? "none"} className="space-y-3">
                  <div className="px-1 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--muted)" }}>
                    {key} — {nameOf(key)} <span style={{ opacity: 0.6 }}>({group.length})</span>
                  </div>
                  {group.map((p) => (
                    <ProductRow
                      key={p.id_product}
                      p={p}
                      materials={materials}
                      recipes={recipes.filter((r) => r.id_product === p.id_product)}
                    />
                  ))}
                </div>
              );
            })}
            {products.length === 0 && (
              <div className="card text-sm" style={{ color: "var(--muted)" }}>
                Belum ada produk.
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
