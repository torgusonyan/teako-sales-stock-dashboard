import PageHeader from "@/components/PageHeader";
import DeleteButton from "@/components/DeleteButton";
import CostCategoryForm from "@/components/CostCategoryForm";
import SearchBox from "@/components/SearchBox";
import { getCostCategories } from "@/lib/queries";
import { formatIDR } from "@/lib/format";
import { deleteCostCategory, toggleCostCategory } from "./actions";

export const dynamic = "force-dynamic";

export default async function BiayaPage() {
  const cats = await getCostCategories();

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Biaya Operasional" showBack />

      <CostCategoryForm />

      <SearchBox scope="biaya-list" placeholder="Cari kategori biaya…" />

      <div id="biaya-list" className="space-y-3">
        {cats.map((c) => (
          <div key={c.id} data-search={`${c.nama} ${c.tipe} ${c.catatan ?? ""}`} className="card flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold">{c.nama}</div>
              <div className="text-xs capitalize" style={{ color: "var(--muted)" }}>
                {c.tipe} · default {formatIDR(c.default_nominal)}
                {c.catatan ? ` · ${c.catatan}` : ""}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <form action={toggleCostCategory}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="aktif" value={String(c.aktif)} />
                <button
                  type="submit"
                  className={`badge ${c.aktif ? "badge-aman" : "badge-habis"}`}
                  title="Klik untuk ubah status"
                >
                  {c.aktif ? "aktif" : "nonaktif"}
                </button>
              </form>
              <DeleteButton
                action={deleteCostCategory}
                id={c.id}
                idField="id"
                confirmText={`Hapus kategori biaya "${c.nama}"?`}
              />
            </div>
          </div>
        ))}
        {cats.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada kategori biaya.
          </div>
        )}
      </div>
    </div>
  );
}
