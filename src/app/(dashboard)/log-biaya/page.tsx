import PageHeader from "@/components/PageHeader";
import DateRangeFilter from "@/components/DateRangeFilter";
import { getOperationalCosts } from "@/lib/queries";
import { formatIDR, isoDate } from "@/lib/format";

export const dynamic = "force-dynamic";

function fmtDateTime(v: string) {
  return new Date(v).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function LogBiayaPage() {
  const costs = await getOperationalCosts();

  return (
    <div className="space-y-4">
      <PageHeader title="Log Biaya Operasional" showBack />

      <DateRangeFilter scope="log-biaya" />

      <div id="log-biaya" className="space-y-4">
      {/* mobile cards */}
      <div className="space-y-3 md:hidden">
        {costs.map((c) => (
          <div key={c.id} data-date={isoDate(c.tanggal)} className="card space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">{c.nama_biaya}</span>
              <span className="text-sm font-semibold">{formatIDR(c.nominal)}</span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs" style={{ color: "var(--muted)" }}>
              <span className="uppercase">{c.tipe_pembayaran}</span>
              {c.keterangan && <span>{c.keterangan}</span>}
              <span>{fmtDateTime(c.tanggal)}</span>
            </div>
          </div>
        ))}
        {costs.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada data biaya.
          </div>
        )}
      </div>

      {/* desktop table */}
      <div className="card hidden overflow-x-auto p-0 md:block">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">Tanggal</th>
              <th className="th">Nama Biaya</th>
              <th className="th">Nominal</th>
              <th className="th">Bayar</th>
              <th className="th">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {costs.map((c) => (
              <tr key={c.id} data-date={isoDate(c.tanggal)}>
                <td className="td">{fmtDateTime(c.tanggal)}</td>
                <td className="td">{c.nama_biaya}</td>
                <td className="td font-medium">{formatIDR(c.nominal)}</td>
                <td className="td uppercase">{c.tipe_pembayaran}</td>
                <td className="td">{c.keterangan ?? "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
