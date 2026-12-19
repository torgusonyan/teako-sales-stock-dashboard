import { getMovements, getMaterialStock } from "@/lib/queries";
import { formatNumber, formatIDR, formatDate } from "@/lib/format";
import type { StockStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LogStokPage() {
  const [movements, stock] = await Promise.all([getMovements(), getMaterialStock()]);
  const info = (id: string) => stock.find((m) => m.id_material === id);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Log Mutasi Stok Material</h1>
      <div className="panel overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-brand text-white">
            <tr>
              <th className="th text-white">ID Material</th>
              <th className="th text-white">Harga Satuan</th>
              <th className="th text-white">Tipe</th>
              <th className="th text-white">Qty Masuk</th>
              <th className="th text-white">Qty Keluar</th>
              <th className="th text-white">Keperluan</th>
              <th className="th text-white">Sisa</th>
              <th className="th text-white">Status</th>
              <th className="th text-white">Lokasi</th>
              <th className="th text-white">Tgl Kirim</th>
              <th className="th text-white">Tgl Tiba</th>
              <th className="th text-white">Tgl Beli</th>
            </tr>
          </thead>
          <tbody>
            {movements.map((mv) => {
              const m = info(mv.id_material);
              const status = (m?.status_stok ?? "aman") as StockStatus;
              return (
                <tr key={mv.id}>
                  <td className="td">{mv.id_material}</td>
                  <td className="td">{formatIDR(m?.harga_satuan ?? 0)}</td>
                  <td className="td">{m?.tipe_material ?? "-"}</td>
                  <td className="td">{formatNumber(mv.quantity_masuk)}</td>
                  <td className="td">{formatNumber(mv.quantity_keluar)}</td>
                  <td className="td">{mv.keperluan ?? "-"}</td>
                  <td className="td">{formatNumber(m?.quantity_left ?? 0)}</td>
                  <td className="td">
                    <span className={`badge badge-${status}`}>{status}</span>
                  </td>
                  <td className="td">{m?.lokasi_penyimpanan ?? "-"}</td>
                  <td className="td">{formatDate(mv.tanggal_pengiriman)}</td>
                  <td className="td">{formatDate(mv.tanggal_tiba)}</td>
                  <td className="td">{formatDate(mv.tanggal_pembelian)}</td>
                </tr>
              );
            })}
            {movements.length === 0 && (
              <tr>
                <td className="td" colSpan={12}>
                  Belum ada data mutasi stok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
