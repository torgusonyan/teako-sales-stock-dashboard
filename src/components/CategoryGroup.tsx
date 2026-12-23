"use client";

import { useState, type ReactNode } from "react";

export default function CategoryGroup({
  prefix,
  nama,
  count,
  children,
  defaultOpen = true,
}: {
  prefix: string | null;
  nama: string;
  count?: number;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="space-y-3" data-group>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide"
        style={{ color: "var(--muted)" }}
      >
        <span>
          {prefix ? `${prefix} — ` : ""}
          {nama}
          {typeof count === "number" && <span style={{ opacity: 0.6 }}> ({count})</span>}
        </span>
        <span aria-hidden style={{ fontSize: "0.9rem" }}>{open ? "▾" : "▸"}</span>
      </button>
      {open && <div className="space-y-3">{children}</div>}
    </div>
  );
}
