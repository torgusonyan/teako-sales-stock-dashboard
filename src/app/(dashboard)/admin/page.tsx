import PageHeader from "@/components/PageHeader";
import LogoutButton from "@/components/LogoutButton";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { updateRole } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = createClient();
  const { data } = await supabase.from("profiles").select("*").order("full_name");
  const profiles = (data as Profile[]) ?? [];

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
    </div>
  );
}
