import KpiCard from "@/components/KpiCard";
import DownloadPdfButton from "@/components/DownloadPdfButton";
import { getSales, getProducts, getMaterialStock } from "@/lib/queries";
import { computeKpi } from "@/lib/kpi";
import { formatIDR, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [sales, products, stock] = await Promise.all([
    getSales(),
    getProducts(),
    getMaterialStock(),
  ]);
  const kpi = computeKpi(sales, products, stock);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">Ringkasan KPI</h1>
          <p className="text-sm" style={{ color: "var(--muted)" }}>
            Gabungan performa penjualan &amp; stok material
          </p>
        </div>
        <DownloadPdfButton targetId="kpi-report" filename="ringkasan-kpi" />
      </div>

      <div id="kpi-report" className="space-y-6">
        {/* Baris keuangan */}
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase" style={{ color: "var(--muted)" }}>
            Keuangan
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <KpiCard label="Total Penjualan (Revenue)" value={formatIDR(kpi.totalRevenue)} />
            <KpiCard label="Laba Kotor" value={formatIDR(kpi.grossProfit)} />
            <KpiCard label="Laba Bersih" value={formatIDR(kpi.cleanProfit)} />
            <KpiCard label="Jumlah Transaksi" value={formatNumber(kpi.totalSales)} />
          </div>
        </section>

        {/* Baris performa (persentase) */}
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase" style={{ color: "var(--muted)" }}>
            Performa Pertumbuhan
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <KpiCard label="Harian" value="Day-to-Day" delta={kpi.growth.day} />
            <KpiCard label="Mingguan" value="Week-to-Week" delta={kpi.growth.week} />
            <KpiCard label="Bulanan" value="Month-to-Month" delta={kpi.growth.month} />
            <KpiCard label="Tahunan" value="Year-to-Year" delta={kpi.growth.year} />
          </div>
        </section>

        {/* Baris stok & produk */}
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase" style={{ color: "var(--muted)" }}>
            Produk &amp; Stok
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <KpiCard label="Produk Terlaris" value={kpi.topProduct} />
            <KpiCard label="Material Terbanyak Terpakai" value={kpi.topUsed} />
            <KpiCard label="Sisa Stok (total unit)" value={formatNumber(kpi.sisaStok)} />
            <KpiCard label="Jumlah Jenis Stok" value={formatNumber(kpi.jumlahStok)} />
          </div>
        </section>
      </div>
    </div>
  );
}
