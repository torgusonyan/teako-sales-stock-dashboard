"use client";

import { useState } from "react";
import { deleteStockIn } from "@/app/(dashboard)/log-stok/actions";

export default function StockInDeleteButton({ movementId }: { movementId: string }) {
  const [pending, setPending] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function onDelete() {
    const alasan = window.prompt(
      "Hapus stok-masuk ini?\nHanya boleh bila belum terpakai penjualan.\nAlasan (opsional):",
      ""
    );
    if (alasan === null) return; // batal
    setPending(true);
    setMsg(null);
    const fd = new FormData();
    fd.set("id", movementId);
    fd.set("alasan", alasan);
    const res = await deleteStockIn(fd);
    setPending(false);
    if (!res.ok) setMsg(res.message);
  }

  return (
    <span>
      <button
        className="text-xs text-red-600 underline"
        onClick={onDelete}
        disabled={pending}
        title="Hapus stok-masuk (hanya bila belum terpakai)"
      >
        Hapus
      </button>
      {msg && <span className="ml-1 text-[11px] text-red-600">{msg}</span>}
    </span>
  );
}
