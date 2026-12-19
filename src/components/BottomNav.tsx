"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const primary = [
  { href: "/", label: "Beranda", icon: HomeIcon },
  { href: "/penjualan", label: "Penjualan", icon: SalesIcon },
  { href: "/input-penjualan", label: "Input", icon: PlusIcon, center: true },
  { href: "/stok", label: "Stok", icon: BoxIcon },
];

const more = [
  { href: "/input-stok", label: "Input Stok" },
  { href: "/log-penjualan", label: "Log Penjualan" },
  { href: "/log-stok", label: "Log Mutasi Stok" },
  { href: "/produk", label: "Kelola Produk" },
  { href: "/material", label: "Kelola Material" },
  { href: "/admin", label: "Admin" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  const moreActive = more.some((m) => isActive(m.href));

  return (
    <>
      {/* sheet "Lainnya" */}
      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/30" />
          <div
            className="card absolute bottom-24 left-1/2 w-[min(420px,calc(100%-2rem))] -translate-x-1/2 space-y-1 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-2 pb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
              Lainnya
            </div>
            {more.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                onClick={() => setOpen(false)}
                className={`block rounded-2xl px-4 py-3 text-sm ${
                  isActive(m.href) ? "font-semibold" : ""
                }`}
                style={{
                  background: isActive(m.href) ? "var(--accent)" : "var(--surface-2)",
                  color: isActive(m.href) ? "var(--accent-ink)" : "var(--text)",
                }}
              >
                {m.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      <nav className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full px-2 py-2 shadow-nav"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        {primary.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          if (item.center) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="mx-1 flex h-12 w-12 items-center justify-center rounded-full"
                style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                aria-label={item.label}
              >
                <Icon />
              </Link>
            );
          }
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-full px-3 py-1.5"
              style={{
                color: active ? "var(--text)" : "var(--muted)",
              }}
            >
              <span style={{ color: active ? "var(--accent-ink)" : "inherit" }}>
                <Icon active={active} />
              </span>
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex min-w-[56px] flex-col items-center gap-0.5 rounded-full px-3 py-1.5"
          style={{ color: moreActive || open ? "var(--text)" : "var(--muted)" }}
          aria-label="Lainnya"
        >
          <MoreIcon />
          <span className="text-[10px] font-medium">Lainnya</span>
        </button>
      </nav>
    </>
  );
}

/* --- ikon SVG sederhana (stroke mengikuti currentColor) --- */
function base(active?: boolean) {
  return {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: active ? "currentColor" : "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
}
function HomeIcon({ active }: { active?: boolean }) {
  return (
    <svg {...base(active)}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" fill="none" />
    </svg>
  );
}
function SalesIcon({ active }: { active?: boolean }) {
  return (
    <svg {...base(active)}>
      <path d="M3 17l5-5 4 4 8-8" />
      <path d="M21 8h-5" fill="none" />
    </svg>
  );
}
function BoxIcon({ active }: { active?: boolean }) {
  return (
    <svg {...base(active)}>
      <path d="M21 8 12 3 3 8l9 5 9-5Z" />
      <path d="M3 8v8l9 5 9-5V8" fill="none" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg {...base(false)} strokeWidth={2.2}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function MoreIcon() {
  return (
    <svg {...base(false)}>
      <circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </svg>
  );
}
