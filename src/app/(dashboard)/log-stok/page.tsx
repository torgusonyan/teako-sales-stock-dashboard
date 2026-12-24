import PageHeader from "@/components/PageHeader";
import DateRangeFilter from "@/components/DateRangeFilter";
import StockInDeleteButton from "@/components/StockInDeleteButton";
import { getMovements, getMaterialStock } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { formatNumber, formatIDR, formatDate, isoDate } from "@/lib/format";
import type { StockStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LogStokPage() {
  const [movements, stock] = await Promise.all([getMovements(), getMaterialStock()]);
  const info = (id: string) => stock.find((m) => m.id_material === id);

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

  return (
    <div className="space-y-4">
      <PageHeader title="Log Mutasi Stok" showBack />

      <DateRangeFilter scope="log-stok" />

      <div id="log-stok" className="space-y-4">
      {/* mobile: kartu */}
      <div className="space-y-3 md:hidden">
        {movements.map((mv) => {
          const m = info(mv.id_material);
          const status = (m?.status_stok ?? "aman") as StockStatus;
          return (
            <div key={mv.id} data-date={isoDate(mv.tanggal_mutasi)} className="card space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{m?.nama_material ?? mv.id_material}</span>
                <span className={`badge badge-${status}`}>{status}</span>
              </div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                {mv.id_material} · {m?.tipe_material ?? "-"}
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs">
                <span className="text-green-600 dark:text-green-400">+{formatNumber(mv.quantity_masuk)}</span>
                <span className="text-red-600 dark:text-red-400">-{formatNumber(mv.quantity_keluar)}</span>
                <span>Sisa: {formatNumber(m?.quantity_left ?? 0)}</span>
                {mv.keperluan && <span>{mv.keperluan}</span>}
                <span style={{ color: "var(--muted)" }}>{formatDate(mv.tanggal_mutasi)}</span>
                {canEdit && mv.tipe_mutasi === "in" && (
                  <StockInDeleteButton movementId={mv.id} />
                )}
              </div>
            </div>
          );
        })}
        {movements.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada data mutasi stok.
          </div>
        )}
      </div>

      {/* desktop: tabel */}
      <div className="card hidden overflow-x-auto p-0 md:block">
        <table className="w-full">
          <thead>
            <tr>
              <th className="th">ID</th>
              <th className="th">Material</th>
              <th className="th">Tipe</th>
              <th className="th">Masuk</th>
              <th className="th">Keluar</th>
              <th className="th">Keperluan</th>
              <th className="th">Sisa</th>
              <th className="th">Status</th>
              <th className="th">Lokasi</th>
              <th className="th">Tgl Beli</th>
              {canEdit && <th className="th">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {movements.map((mv) => {
              const m = info(mv.id_material);
              const status = (m?.status_stok ?? "aman") as StockStatus;
              return (
                <tr key={mv.id} data-date={isoDate(mv.tanggal_mutasi)}>
                  <td className="td">{mv.id_material}</td>
                  <td className="td">{m?.nama_material ?? "-"}</td>
                  <td className="td">{m?.tipe_material ?? "-"}</td>
                  <td className="td">{formatNumber(mv.quantity_masuk)}</td>
                  <td className="td">{formatNumber(mv.quantity_keluar)}</td>
                  <td className="td">{mv.keperluan ?? "-"}</td>
                  <td className="td">{formatNumber(m?.quantity_left ?? 0)}</td>
                  <td className="td"><span className={`badge badge-${status}`}>{status}</span></td>
                  <td className="td">{m?.lokasi_penyimpanan ?? "-"}</td>
                  <td className="td">{formatDate(mv.tanggal_pembelian)}</td>
                  {canEdit && (
                    <td className="td">
                      {mv.tipe_mutasi === "in" ? (
                        <StockInDeleteButton movementId={mv.id} />
                      ) : (
                        <span className="text-[11px]" style={{ color: "var(--muted)" }}>
                          {mv.tipe_mutasi}
                        </span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
