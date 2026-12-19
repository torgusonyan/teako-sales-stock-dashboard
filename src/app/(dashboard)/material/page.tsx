import PageHeader from "@/components/PageHeader";
import DeleteButton from "@/components/DeleteButton";
import MaterialForm from "@/components/MaterialForm";
import { getMaterials, getCategories } from "@/lib/queries";
import { formatIDR, formatNumber } from "@/lib/format";
import { deleteMaterial } from "./actions";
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
          <div key={m.id_material} className="card flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">{m.nama_material}</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                {m.id_material} · {m.tipe_material ?? "-"} · {m.satuan ?? "-"} · {formatIDR(m.harga_satuan)}
              </div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                min {formatNumber(m.stok_minimum)} · {m.lokasi_penyimpanan ?? "-"}
              </div>
            </div>
            <DeleteButton
              action={deleteMaterial}
              id={m.id_material}
              idField="id_material"
              confirmText={`Hapus "${m.nama_material}" beserta SELURUH riwayat mutasi stoknya? Tindakan ini tidak bisa dibatalkan.`}
            />
          </div>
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
