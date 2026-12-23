import PageHeader from "@/components/PageHeader";
import LogoutButton from "@/components/LogoutButton";
import CategoryGroup from "@/components/CategoryGroup";
import { createClient } from "@/lib/supabase/server";
import { getRemainingBatches, getMaterials } from "@/lib/queries";
import { formatIDR, formatNumber, formatDateTime } from "@/lib/format";
import type { Profile } from "@/lib/types";
import { updateRole } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = createClient();
  const { data } = await supabase.from("profiles").select("*").order("full_name");
  const profiles = (data as Profile[]) ?? [];
  const [batches, materials] = await Promise.all([getRemainingBatches(), getMaterials()]);
  const matName = (id: string) =>
    materials.find((m) => m.id_material === id)?.nama_material ?? id;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const me = profiles.find((p) => p.id === user?.id);
  const isAdmin = me?.role === "admin";

  return (
    <div className="space-y-4">
      <PageHeader title="Admin" showBack />

      <div className="card flex items-center justify-between">
        <div>
          <div className="text-sm font-semibold">{user?.email}</div>
          <div className="text-xs capitalize" style={{ color: "var(--muted)" }}>
            Peran: {me?.role ?? "tamu"}
          </div>
        </div>
        <LogoutButton />
      </div>

      {!isAdmin && (
        <div className="card text-sm">
          Hanya <b>admin</b> yang dapat mengubah peran. Perubahan hanya berhasil jika akun Anda
          admin (dijaga oleh RLS).
        </div>
      )}

      <div className="space-y-3">
        {profiles.map((p) => (
          <div key={p.id} className="card space-y-2">
            <div>
              <div className="text-sm font-semibold">{p.full_name ?? "-"}</div>
              <div className="font-mono text-[10px]" style={{ color: "var(--muted)" }}>
                {p.id}
              </div>
            </div>
            <form action={updateRole} className="flex items-center gap-2">
              <input type="hidden" name="id" value={p.id} />
              <select name="role" defaultValue={p.role} className="input flex-1 py-2">
                <option value="admin">admin</option>
                <option value="editor">editor</option>
                <option value="viewer">viewer</option>
              </select>
              <button className="btn btn-ghost px-4 py-2" type="submit">
                Simpan
              </button>
            </form>
          </div>
        ))}
        {profiles.length === 0 && (
          <div className="card text-sm" style={{ color: "var(--muted)" }}>
            Belum ada pengguna terdaftar.
          </div>
        )}
      </div>

      <div className="card text-xs" style={{ color: "var(--muted)" }}>
        <b>admin</b> kelola pengguna &amp; data · <b>editor</b> input penjualan &amp; stok ·{" "}
        <b>viewer</b> hanya melihat.
      </div>

      {isAdmin && (
        <div className="space-y-3">
          <div className="px-1 text-sm font-semibold">Rincian Batch Stok (FIFO)</div>
          <div className="card text-xs" style={{ color: "var(--muted)" }}>
            Sisa lapisan biaya per bahan, urut FIFO (yang paling atas dikonsumsi lebih dulu).
            Audit saja — dibuat otomatis dari stok masuk.
          </div>
          {(() => {
            const byMat = new Map<string, typeof batches>();
            batches.forEach((b) => {
              const arr = byMat.get(b.material_id) ?? [];
              arr.push(b);
              byMat.set(b.material_id, arr);
            });
            if (byMat.size === 0) {
              return (
                <div className="card text-sm" style={{ color: "var(--muted)" }}>
                  Belum ada batch tersisa.
                </div>
              );
            }
            return Array.from(byMat.entries()).map(([mid, list]) => (
              <CategoryGroup
                key={mid}
                prefix={mid}
                nama={matName(mid)}
                count={list.length}
                defaultOpen={false}
              >
                {list.map((b) => (
                  <div key={b.id} className="soft flex items-center justify-between p-3 text-xs">
                    <div>
                      <div className="font-medium">
                        sisa {formatNumber(b.qty_remaining)} / {formatNumber(b.qty_received)}
                      </div>
                      <div style={{ color: "var(--muted)" }}>
                        masuk {formatDateTime(b.received_at)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold">{formatIDR(b.unit_cost)}</div>
                      <div style={{ color: "var(--muted)" }}>/satuan</div>
                    </div>
                  </div>
                ))}
              </CategoryGroup>
            ));
          })()}
        </div>
      )}
    </div>
  );
}
