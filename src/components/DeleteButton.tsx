"use client";

import { useState, useTransition } from "react";

export default function DeleteButton({
  action,
  id,
  idField,
  extra,
  label = "Hapus",
  confirmText = "Yakin hapus data ini?",
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; message: string } | void>;
  id: string;
  idField: string;
  extra?: Record<string, string>;
  label?: string;
  confirmText?: string;
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function onClick() {
    if (!confirm(confirmText)) return;
    setErr(null);
    const fd = new FormData();
    fd.set(idField, id);
    if (extra) Object.entries(extra).forEach(([k, v]) => fd.set(k, v));
    start(async () => {
      const res = await action(fd);
      if (res && res.ok === false) setErr(res.message);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={onClick}
        className="btn btn-ghost px-4 py-2 text-red-600"
        disabled={pending}
        type="button"
      >
        {pending ? "..." : label}
      </button>
      {err && <span className="max-w-[160px] text-right text-[10px] text-red-600">{err}</span>}
    </div>
  );
}
