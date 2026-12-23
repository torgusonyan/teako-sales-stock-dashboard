"use client";

import { useState } from "react";
import type { Addon, Material } from "@/lib/types";
import { formatIDR, formatNumber } from "@/lib/format";
import { updateAddon, deleteAddon } from "@/app/(dashboard)/addon/actions";

export default function AddonRow({ a, materials }: { a: Addon; materials: Material[] }) {
  const [editing, setEditing] = useState(false);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const matName = materials.find((m) => m.id_material === a.id_material)?.nama_material ?? a.id_material;

  async function onSave(formData: FormData) {
    setPending(true);
    setMsg(null);
    const res = await updateAddon(formData);
    setPending(false);
    if (res.ok) setEditing(false);
    else setMsg(res.message);
  }

  async function onDelete() {
    if (!confirm(`Hapus add-on "${a.nama}"?`)) return;
    setPending(true);
    const fd = new FormData();
    fd.set("id", a.id);
    await deleteAddon(fd);
    setPending(false);
  }

  if (editing) {
    return (
      <form action={onSave} className="card space-y-3">
        <input type="hidden" name="id" value={a.id} />
        <label className="field">
          <span className="text-sm">Nama</span>
          <input name="nama" className="input" defaultValue={a.nama} required />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="field">
            <span className="text-sm">Harga Jual</span>
            <input name="harga_jual" type="number" step="0.01" className="input" defaultValue={a.harga_jual} />
          </label>
          <label className="field">
            <span className="text-sm">Qty Bahan / Add-on</span>
            <input name="qty_used" type="number" step="0.0001" className="input" defaultValue={a.qty_used} />
          </label>
        </div>
        <label className="field">
          <span className="text-sm">Status</span>
          <select name="aktif" className="input" defaultValue={String(a.aktif)}>
            <option value="true">aktif</option>
            <option value="false">nonaktif</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" type="submit" disabled={pending}>
            {pending ? "..." : "Simpan"}
          </button>
          <button className="btn btn-ghost" type="button" onClick={() => setEditing(false)}>
            Batal
          </button>
        </div>
        {msg && <p className="text-sm text-red-600">{msg}</p>}
      </form>
    );
  }

  return (
    <div className="card flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm font-semibold">
          {a.nama} {!a.aktif && <span className="text-xs text-red-500">(nonaktif)</span>}
        </div>
        <div className="text-xs" style={{ color: "var(--muted)" }}>
          jual {formatIDR(a.harga_jual)} · {formatNumber(a.qty_used)} {a.satuan ?? ""} {matName}
        </div>
      </div>
      <div className="flex shrink-0 gap-2">
        <button className="btn btn-ghost px-3 py-2" onClick={() => setEditing(true)}>Ubah</button>
        <button className="btn btn-ghost px-3 py-2 text-red-600" onClick={onDelete} disabled={pending}>
          Hapus
        </button>
      </div>
    </div>
  );
}
