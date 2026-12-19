import { getMaterials } from "@/lib/queries";
import { formatIDR, formatNumber } from "@/lib/format";
import { createMaterial, deleteMaterial } from "./actions";

export const dynamic = "force-dynamic";

export default async function MaterialPage() {
  const materials = await getMaterials();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">Kelola Material</h1>

      <form
        action={createMaterial}
        className="panel grid max-w-3xl grid-cols-1 gap-4 p-6 md:grid-cols-2"
      >
        <label className="space-y-1">
          <span className="text-sm">ID Material</span>
          <input name="id_material" className="input" placeholder="mis. SM-03" required />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Gunakan kode singkat, mis. <b>SM-03</b> (Semen), <b>BS-01</b> (Besi).
          </span>
        </label>
        <label className="space-y-1">
          <span className="text-sm">Nama Material</span>
          <input name="nama_material" className="input" required />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Tipe Material</span>
          <input name="tipe_material" className="input" placeholder="mis. Besi & Pembesian" />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Satuan</span>
          <input name="satuan" className="input" placeholder="zak / btg / kg / m3" />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Harga Satuan (IDR)</span>
          <input name="harga_satuan" type="number" step="0.01" className="input" defaultValue={0} />
        </label>
        <label className="space-y-1">
          <span className="text-sm">Stok Minimum</span>
          <input name="stok_minimum" type="number" step="0.01" className="input" defaultValue={0} />
          <span className="text-xs" style={{ color: "var(--muted)" }}>
            Batas untuk status &quot;menipis&quot;.
          </span>
        </label>
        <label className="space-y-1 md:col-span-2">
          <span className="text-sm">Lokasi Penyimpanan</span>
          <input name="lokasi_penyimpanan" className="input" placeholder="mis. Gudang - Rak A1" />
        </label>
        <div className="md:col-span-2">
          <button className="btn btn-primary" type="submit">
            Tambah Material
          </button>
        </div>
      </form>

      <div className="panel overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-brand text-white">
            <tr>
              <th className="th text-white">ID</th>
              <th className="th text-white">Nama</th>
              <th className="th text-white">Tipe</th>
              <th className="th text-white">Satuan</th>
              <th className="th text-white">Harga</th>
              <th className="th text-white">Stok Min.</th>
              <th className="th text-white">Lokasi</th>
              <th className="th text-white">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {materials.map((m) => (
              <tr key={m.id_material}>
                <td className="td font-mono">{m.id_material}</td>
                <td className="td">{m.nama_material}</td>
                <td className="td">{m.tipe_material ?? "-"}</td>
                <td className="td">{m.satuan ?? "-"}</td>
                <td className="td">{formatIDR(m.harga_satuan)}</td>
                <td className="td">{formatNumber(m.stok_minimum)}</td>
                <td className="td">{m.lokasi_penyimpanan ?? "-"}</td>
                <td className="td">
                  <form action={deleteMaterial}>
                    <input type="hidden" name="id_material" value={m.id_material} />
                    <button className="btn btn-ghost py-1 text-red-600" type="submit">
                      Hapus
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {materials.length === 0 && (
              <tr>
                <td className="td" colSpan={8}>
                  Belum ada material.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
