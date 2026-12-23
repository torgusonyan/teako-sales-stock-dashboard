import PageHeader from "@/components/PageHeader";
import DateRangeFilter from "@/components/DateRangeFilter";
import { getSalesAudit } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, isoDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const FIELD_LABEL: Record<string, string> = {
  quantity: "Qty",
  harga_satuan: "Harga Satuan",
  discount: "Diskon",
  tipe_pembayaran: "Tipe Bayar",
  remarks: "Remarks",
  id_product: "Produk",
  tanggal_beli: "Tanggal",
  DELETED: "DIHAPUS",
};

export default async function LogAuditPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  let role = "viewer";
  if (user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    role = data?.role ?? "viewer";
  }
  const canView = role === "editor" || role === "admin";

  if (!canView) {
    return (
      <div className="space-y-4">
        <PageHeader title="Log Audit" showBack />
        <div className="card text-sm" style={{ color: "var(--muted)" }}>
          Hanya editor/admin yang dapat melihat log audit.
        </div>
      </div>
    );
  }

  const rows = await getSalesAudit();

  return (
    <div className="space-y-4">
      <PageHeader title="Log Audit Penjualan" showBack />
      <div className="card text-xs" style={{ color: "var(--muted)" }}>
        Riwayat perubahan &amp; penghapusan penjualan (siapa &amp; kapan). 200 terbaru.
      </div>

      <DateRangeFilter scope="log-audit" />

      <div id="log-audit" className="space-y-3">
        {rows.map((r) => (
          <div key={r.id} data-date={isoDate(r.changed_at)} className="card space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">
                {r.field === "DELETED" ? (
                  <span className="text-red-600">Penjualan dihapus</span>
                ) : (
                  <>Ubah {FIELD_LABEL[r.field] ?? r.field}</>
                )}
              </span>
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                {formatDateTime(r.changed_at)}
              </span>
            </div>
            {r.field === "DELETED" ? (
              <div className="text-xs" style={{ color: "var(--muted)" }}>
                {r.old_value}
              </div>
            ) : (
              <div className="text-xs">
                <span style={{ color: "var(--muted)" }}>{r.old_value ?? "-"}</span>
                {" → "}
                <span className="font-medium">{r.new_value ?? "-"}</span>
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada aktivitas audit.
          </div>
        )}
      </div>
    </div>
  );
}
