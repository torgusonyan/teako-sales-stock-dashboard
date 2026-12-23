import PageHeader from "@/components/PageHeader";
import { getSales, getProducts, getCostLayerFlags } from "@/lib/queries";
import { formatIDR, formatNumber, formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LogPenjualanPage() {
  const [sales, products, flags] = await Promise.all([
    getSales(),
    getProducts(),
    getCostLayerFlags(),
  ]);
  const nameOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.nama_produk ?? "-";
  const typeOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.tipe_produk ?? "-";

  return (
    <div className="space-y-4">
      <PageHeader title="Log Penjualan" showBack />

      {/* mobile: kartu */}
      <div className="space-y-3 md:hidden">
        {sales.map((s) => (
          <div key={s.id} className="card space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {nameOf(s.id_product)}
                {flags[s.id]?.estimated && (
                  <span
                    className="ml-2 rounded-md px-2 py-0.5 text-[11px] align-middle"
                    style={{ background: "rgba(245,197,66,0.18)", color: "#8a6d1a" }}
                    title={`HPP estimasi — stok batch kurang${flags[s.id].unallocated ? ` (${formatNumber(flags[s.id].unallocated)} unit)` : ""}`}
                  >
                    ⚠ est.
                  </span>
                )}
              </span>
              <span className="text-sm font-semibold">
                {formatIDR(Number(s.total) + Number(s.addons_total ?? 0))}
              </span>
            </div>
            <div className="text-xs" style={{ color: "var(--muted)" }}>
              {s.nomor_penjualan ?? "-"} · {typeOf(s.id_product)}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
              <span>Qty: {formatNumber(s.quantity)}</span>
              <span>Diskon: {formatIDR(s.discount)}</span>
              {Number(s.addons_total ?? 0) > 0 && (
                <span>Add-on: {formatIDR(Number(s.addons_total))}</span>
              )}
              <span>HPP: {formatIDR(Number(s.hpp_snapshot ?? 0))}</span>
              <span>
                Margin:{" "}
                {(() => {
                  const rev = Number(s.total) + Number(s.addons_total ?? 0);
                  const m = rev - Number(s.hpp_snapshot ?? 0);
                  return (
                    <span style={{ color: m >= 0 ? "#16a34a" : "#ef4444" }}>{formatIDR(m)}</span>
                  );
                })()}
              </span>
              <span className="capitalize">{s.tipe_pembayaran}{s.remarks ? ` · ${s.remarks}` : ""}</span>
              <span style={{ color: "var(--muted)" }}>{formatDateTime(s.tanggal_beli)}</span>
            </div>
          </div>
        ))}
        {sales.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada data penjualan.
          </div>
        )}
      </div>

      {/* desktop: tabel */}
      <div className="card hidden overflow-x-auto p-0 md:block">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">No. Penjualan</th>
              <th className="th">Produk</th>
              <th className="th">Tipe</th>
              <th className="th">Qty</th>
              <th className="th">Harga</th>
              <th className="th">Diskon</th>
              <th className="th">Total</th>
              <th className="th">HPP</th>
              <th className="th">Margin</th>
              <th className="th">Tgl</th>
              <th className="th">Bayar</th>
              <th className="th">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id}>
                <td className="td">{s.nomor_penjualan ?? "-"}</td>
                <td className="td">{nameOf(s.id_product)}</td>
                <td className="td">{typeOf(s.id_product)}</td>
                <td className="td">{formatNumber(s.quantity)}</td>
                <td className="td">{formatIDR(s.harga_satuan)}</td>
                <td className="td">{formatIDR(s.discount)}</td>
                <td className="td font-medium">
                  {formatIDR(Number(s.total) + Number(s.addons_total ?? 0))}
                </td>
                <td className="td">
                  {formatIDR(Number(s.hpp_snapshot ?? 0))}
                  {flags[s.id]?.estimated && (
                    <span
                      className="ml-1 rounded px-1 text-[11px]"
                      style={{ background: "rgba(245,197,66,0.18)", color: "#8a6d1a" }}
                      title={`HPP estimasi${flags[s.id].unallocated ? ` — ${formatNumber(flags[s.id].unallocated)} unit tak teralokasi` : ""}`}
                    >
                      est
                    </span>
                  )}
                </td>
                {(() => {
                  const m = Number(s.total) + Number(s.addons_total ?? 0) - Number(s.hpp_snapshot ?? 0);
                  return (
                    <td className="td" style={{ color: m >= 0 ? "#16a34a" : "#ef4444" }}>
                      {formatIDR(m)}
                    </td>
                  );
                })()}
                <td className="td">{formatDateTime(s.tanggal_beli)}</td>
                <td className="td capitalize">{s.tipe_pembayaran}</td>
                <td className="td">{s.remarks ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
