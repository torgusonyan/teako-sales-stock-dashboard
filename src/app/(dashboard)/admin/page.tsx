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
      <h1 className="text-xl font-bold">Admin — Manajemen Pengguna</h1>
      {!isAdmin && (
        <div className="panel border-amber-300 p-4 text-sm">
          Anda masuk sebagai <b>{me?.role ?? "tamu"}</b>. Hanya <b>admin</b> yang dapat mengubah
          peran. Perubahan di bawah hanya berhasil jika akun Anda admin (diatur oleh RLS).
        </div>
      )}

      <div className="panel overflow-x-auto p-0">
        <table className="w-full">
          <thead className="bg-brand text-white">
            <tr>
              <th className="th text-white">Nama</th>
              <th className="th text-white">User ID</th>
              <th className="th text-white">Peran</th>
              <th className="th text-white">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map((p) => (
              <tr key={p.id}>
                <td className="td">{p.full_name ?? "-"}</td>
                <td className="td font-mono text-xs">{p.id}</td>
                <td className="td capitalize">{p.role}</td>
                <td className="td">
                  <form action={updateRole} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <select name="role" defaultValue={p.role} className="input w-32 py-1">
                      <option value="admin">admin</option>
                      <option value="editor">editor</option>
                      <option value="viewer">viewer</option>
                    </select>
                    <button className="btn btn-ghost py-1" type="submit">
                      Simpan
                    </button>
                  </form>
                </td>
              </tr>
            ))}
            {profiles.length === 0 && (
              <tr>
                <td className="td" colSpan={4}>
                  Belum ada pengguna terdaftar.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="panel p-4 text-sm" style={{ color: "var(--muted)" }}>
        <b>Peran:</b> <b>admin</b> kelola pengguna &amp; semua data · <b>editor</b> input penjualan
        &amp; stok · <b>viewer</b> hanya melihat dashboard.
      </div>
    </div>
  );
}
