import PageHeader from "@/components/PageHeader";
import MaterialForm from "@/components/MaterialForm";
import MaterialRow from "@/components/MaterialRow";
import CategoryGroup from "@/components/CategoryGroup";
import SearchBox from "@/components/SearchBox";
import { getMaterials, getCategories } from "@/lib/queries";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MaterialPage() {
  const [materials, categories] = await Promise.all([
    getMaterials(),
    getCategories("bahan"),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Stok" showBack />

      <MaterialForm categories={categories as Category[]} />

      {(() => {
        const cats = categories as Category[];
        const nameOf = (prefix: string | null) =>
          cats.find((c) => c.prefix === prefix)?.nama ?? prefix ?? "Tanpa Kategori";

        const groupKeys = [
          ...cats.map((c) => c.prefix),
          ...Array.from(new Set(materials.map((m) => m.kategori).filter((k) => !cats.some((c) => c.prefix === k)))),
        ];
        const seen = new Set<string | null>();

        return (
          <>
            <SearchBox scope="bahan-list" placeholder="Cari bahan (nama / ID / kategori)…" />
            <div id="bahan-list" className="space-y-5">
              {groupKeys.map((key) => {
                if (seen.has(key)) return null;
                seen.add(key);
                const group = materials.filter((m) => m.kategori === key);
                if (group.length === 0) return null;
                return (
                  <CategoryGroup key={key ?? "none"} prefix={key} nama={nameOf(key)} count={group.length}>
                    {group.map((m) => (
                      <div key={m.id_material} data-search={`${m.nama_material} ${m.id_material} ${key ?? ""} ${nameOf(key)}`}>
                        <MaterialRow m={m} categories={cats} />
                      </div>
                    ))}
                  </CategoryGroup>
                );
              })}
              {materials.length === 0 && (
                <div className="card text-sm" style={{ color: "var(--muted)" }}>
                  Belum ada bahan.
                </div>
              )}
            </div>
          </>
        );
      })()}
    </div>
  );
}
