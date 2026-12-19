import PageHeader from "@/components/PageHeader";
import MaterialForm from "@/components/MaterialForm";
import MaterialRow from "@/components/MaterialRow";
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
      <PageHeader title="Kelola Bahan" showBack />

      <MaterialForm categories={categories as Category[]} />

      <div className="space-y-3">
        {materials.map((m) => (
          <MaterialRow key={m.id_material} m={m} />
        ))}
        {materials.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada bahan.
          </div>
        )}
      </div>
    </div>
  );
}
