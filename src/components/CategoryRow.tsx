"use client";

import { useState } from "react";
import DeleteButton from "@/components/DeleteButton";
import { updateCategory, deleteCategory } from "@/app/(dashboard)/kategori/actions";

export default function CategoryRow({
  prefix,
  nama,
  domain,
}: {
  prefix: string;
  nama: string;
  domain: string;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(nama);
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onSave() {
    setPending(true);
    setMsg(null);
    const fd = new FormData();
    fd.set("prefix", prefix);
    fd.set("domain", domain);
    fd.set("nama", value);
    const res = await updateCategory(fd);
    setPending(false);
    if (res.ok) setEditing(false);
    else setMsg(res.message);
  }

  return (
    <div
      data-search={`${prefix} ${nama} ${domain}`}
      className="card flex items-center justify-between gap-3"
    >
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{prefix}</div>
        {editing ? (
          <input
            className="input mt-1"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoFocus
          />
        ) : (
          <div className="text-xs" style={{ color: "var(--muted)" }}>
            {nama}
          </div>
        )}
        {msg && <div className="mt-1 text-xs text-red-600">{msg}</div>}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {editing ? (
          <>
            <button className="btn btn-primary px-3 py-2" onClick={onSave} disabled={pending}>
              {pending ? "..." : "Simpan"}
            </button>
            <button
              className="btn btn-ghost px-3 py-2"
              onClick={() => {
                setEditing(false);
                setValue(nama);
                setMsg(null);
              }}
            >
              Batal
            </button>
          </>
        ) : (
          <>
            <button className="btn btn-ghost px-3 py-2" onClick={() => setEditing(true)}>
              Ubah
            </button>
            <DeleteButton
              action={deleteCategory}
              id={prefix}
              idField="prefix"
              extra={{ domain }}
              confirmText={`Hapus kategori ${prefix} (${nama}) — ${domain}?`}
            />
          </>
        )}
      </div>
    </div>
  );
}
