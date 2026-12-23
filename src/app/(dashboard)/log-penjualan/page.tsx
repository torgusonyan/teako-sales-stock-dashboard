import PageHeader from "@/components/PageHeader";
import SaleLogRow from "@/components/SaleLogRow";
import SaleRowActions from "@/components/SaleRowActions";
import DateRangeFilter from "@/components/DateRangeFilter";
import { getSales, getProducts, getCostLayerFlags, getSalesWithAddons } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { formatIDR, formatNumber, formatDateTime, isoDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function LogPenjualanPage() {
  const [sales, products, flags, addonSales] = await Promise.all([
    getSales(),
    getProducts(),
    getCostLayerFlags(),
    getSalesWithAddons(),
  ]);

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let role = "viewer";
  if (user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    role = data?.role ?? "viewer";
  }
  const canEdit = role === "editor" || role === "admin";
  const isAdmin = role === "admin";

  const nameOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.nama_produk ?? "-";
  const typeOf = (id: string | null) =>
    products.find((p) => p.id_product === id)?.tipe_produk ?? "-";

  return (
    <div className="space-y-4">
      <PageHeader title="Log Penjualan" showBack />

      <DateRangeFilter scope="log-penjualan" />

      <div id="log-penjualan" className="space-y-4">
      {/* mobile: kartu (dengan edit/hapus utk editor+admin) */}
      <div className="space-y-3 md:hidden">
        {sales.map((s) => (
          <div key={s.id} data-date={isoDate(s.tanggal_beli)}>
            <SaleLogRow
              s={s}
              products={products}
              canEdit={canEdit}
              isAdmin={isAdmin}
              hasAddon={addonSales.has(s.id)}
              estimated={!!flags[s.id]?.estimated}
              unallocated={flags[s.id]?.unallocated ?? 0}
            />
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
              {canEdit && <th className="th">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} data-date={isoDate(s.tanggal_beli)}>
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
                {canEdit && (
                  <td className="td">
                    <SaleRowActions
                      s={s}
                      products={products}
                      isAdmin={isAdmin}
                      hasAddon={addonSales.has(s.id)}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
