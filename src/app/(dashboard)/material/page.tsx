import PageHeader from "@/components/PageHeader";
import DeleteButton from "@/components/DeleteButton";
import { getMaterials } from "@/lib/queries";
import { formatIDR, formatNumber } from "@/lib/format";
import { createMaterial, deleteMaterial } from "./actions";

export const dynamic = "force-dynamic";

export default async function MaterialPage() {
  const materials = await getMaterials();

  return (
    <div className="space-y-4">
      <PageHeader title="Kelola Bahan" showBack />

      <form action={createMaterial} className="card grid grid-cols-1 gap-4">
        <label className="field">
          <span className="text-sm">ID Bahan</span>
          <input name="id_material" className="input" placeholder="mis. SM-03" required />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Gunakan kode singkat, mis. <b>SM-03</b> (Semen), <b>BS-01</b> (Besi).
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Nama Bahan</span>
          <input name="nama_material" className="input" required />
        </label>
        <label className="field">
          <span className="text-sm">Tipe Bahan</span>
          <input name="tipe_material" className="input" placeholder="mis. Besi & Pembesian" />
        </label>
        <label className="field">
          <span className="text-sm">Satuan</span>
          <input name="satuan" className="input" placeholder="zak / btg / kg / m3" />
        </label>
        <label className="field">
          <span className="text-sm">Harga Satuan (IDR)</span>
          <input name="harga_satuan" type="number" step="0.01" className="input" defaultValue={0} />
        </label>
        <label className="field">
          <span className="text-sm">Stok Minimum</span>
          <input name="stok_minimum" type="number" step="0.01" className="input" defaultValue={0} />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Batas untuk status &quot;menipis&quot;.
          </span>
        </label>
        <label className="field">
          <span className="text-sm">Lokasi Penyimpanan</span>
          <input name="lokasi_penyimpanan" className="input" placeholder="mis. Gudang - Rak A1" />
        </label>
        <button className="btn btn-primary w-full" type="submit">
          Tambah Material
        </button>
      </form>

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
