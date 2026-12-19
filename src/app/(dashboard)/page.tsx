import KpiCard from "@/components/KpiCard";
import PageHeader from "@/components/PageHeader";
import ReportPdfButton from "@/components/ReportPdfButton";
import { getSales, getProducts, getMaterialStock, getOperationalCosts } from "@/lib/queries";
import { computeKpi } from "@/lib/kpi";
import { formatIDR, formatNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [sales, products, stock, costs] = await Promise.all([
    getSales(),
    getProducts(),
    getMaterialStock(),
    getOperationalCosts(),
  ]);
  const kpi = computeKpi(sales, products, stock, costs);

  return (
    <div className="space-y-5">
      <PageHeader title="Teako Cups" />

      <div id="kpi-report" className="space-y-5">
        {/* kartu utama: revenue (aksen lime) */}
        <KpiCard label="Total Penjualan (Revenue)" value={formatIDR(kpi.totalRevenue)} accent />

        <div className="grid grid-cols-2 gap-3">
          <KpiCard label="Laba Kotor" value={formatIDR(kpi.grossProfit)} />
          <KpiCard label="Laba Bersih" value={formatIDR(kpi.cleanProfit)} hint="setelah biaya operasional" />
          <KpiCard label="Total Biaya Operasional" value={formatIDR(kpi.totalOpFee)} />
          <KpiCard label="Jumlah Transaksi" value={formatNumber(kpi.totalSales)} />
        </div>

        <div>
          <div className="mb-2 px-1 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            Performa Pertumbuhan
          </div>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Harian" value="Day-to-Day" delta={kpi.growth.day} />
            <KpiCard label="Mingguan" value="Week-to-Week" delta={kpi.growth.week} />
            <KpiCard label="Bulanan" value="Month-to-Month" delta={kpi.growth.month} />
            <KpiCard label="Tahunan" value="Year-to-Year" delta={kpi.growth.year} />
          </div>
        </div>

        <div>
          <div className="mb-2 px-1 text-xs font-semibold" style={{ color: "var(--muted)" }}>
            Produk &amp; Stok
          </div>
          <div className="grid grid-cols-2 gap-3">
            <KpiCard label="Produk Terlaris" value={kpi.topProduct} />
            <KpiCard label="Bahan Terpakai" value={kpi.topUsed} />
            <KpiCard label="Sisa Stok (unit)" value={formatNumber(kpi.sisaStok)} />
            <KpiCard label="Jenis Stok" value={formatNumber(kpi.jumlahStok)} />
          </div>
        </div>

      </div>

      <ReportPdfButton sales={sales} products={products} stock={stock} costs={costs} />
    </div>
  );
}
