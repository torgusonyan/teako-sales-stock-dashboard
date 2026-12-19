import { getSales, getProducts } from "@/lib/queries";
import { formatIDR, formatNumber, formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LogPenjualanPage() {
  const [sales, products] = await Promise.all([getSales(), getProducts()]);
  const nameOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.nama_produk ?? "-";
  const typeOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.tipe_produk ?? "-";

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Log Penjualan</h1>
      <div className="panel overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-brand text-white">
            <tr>
              <th className="th text-white">ID Produk</th>
              <th className="th text-white">Nama Produk</th>
              <th className="th text-white">Tipe</th>
              <th className="th text-white">No. Penjualan</th>
              <th className="th text-white">Qty</th>
              <th className="th text-white">Harga Satuan</th>
              <th className="th text-white">Diskon</th>
              <th className="th text-white">Total</th>
              <th className="th text-white">Tgl Beli</th>
              <th className="th text-white">Pembayaran</th>
              <th className="th text-white">Bank Tujuan</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id}>
                <td className="td">{s.id_product ?? "-"}</td>
                <td className="td">{nameOf(s.id_product)}</td>
                <td className="td">{typeOf(s.id_product)}</td>
                <td className="td">{s.nomor_penjualan ?? "-"}</td>
                <td className="td">{formatNumber(s.quantity)}</td>
                <td className="td">{formatIDR(s.harga_satuan)}</td>
                <td className="td">{formatIDR(s.discount)}</td>
                <td className="td font-medium">{formatIDR(s.total)}</td>
                <td className="td">{formatDate(s.tanggal_beli)}</td>
                <td className="td capitalize">{s.tipe_pembayaran}</td>
                <td className="td">{s.bank_tujuan ?? "-"}</td>
              </tr>
            ))}
            {sales.length === 0 && (
              <tr>
                <td className="td" colSpan={11}>
                  Belum ada data penjualan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
