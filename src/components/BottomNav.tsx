"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const primary = [
  { href: "/", label: "Beranda", icon: HomeIcon },
  { href: "/penjualan", label: "Penjualan", icon: SalesIcon },
  { href: "/stok", label: "Stok", icon: BoxIcon },
];

const more = [
  { href: "/log-penjualan", label: "Log Penjualan" },
  { href: "/log-stok", label: "Log Mutasi Stok" },
  { href: "/log-biaya", label: "Log Biaya Operasional" },
  { href: "/produk", label: "Kelola Produk" },
  { href: "/material", label: "Kelola Bahan" },
  { href: "/biaya", label: "Kelola Biaya Operasional" },
  { href: "/kategori", label: "Kelola Kategori" },
  { href: "/admin", label: "Admin" },
];

const inputOptions = [
  { href: "/input-penjualan", label: "Input Penjualan", icon: "💰" },
  { href: "/input-stok", label: "Input Stok", icon: "📦" },
  { href: "/input-biaya", label: "Input Biaya Operasional", icon: "🧾" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [sheet, setSheet] = useState<null | "more" | "input">(null);
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);
  const moreActive = more.some((m) => isActive(m.href));

  const closeAll = () => setSheet(null);

  return (
    <>
      {sheet && (
        <div className="fixed inset-0 z-40" onClick={closeAll}>
          <div className="absolute inset-0 bg-black/30" />
          <div
            className="card absolute bottom-24 left-1/2 w-[min(420px,calc(100%-2rem))] -translate-x-1/2 space-y-1 p-3"
            onClick={(e) => e.stopPropagation()}
          >
            {sheet === "input" ? (
              <>
                <div className="px-2 pb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
                  Input Baru
                </div>
                {inputOptions.map((o) => (
                  <Link
                    key={o.href}
                    href={o.href}
                    onClick={closeAll}
                    className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm"
                    style={{ background: "var(--surface-2)", color: "var(--text)" }}
                  >
                    <span className="text-lg">{o.icon}</span> {o.label}
                  </Link>
                ))}
              </>
            ) : (
              <>
                <div className="px-2 pb-2 text-xs font-semibold" style={{ color: "var(--muted)" }}>
                  Lainnya
                </div>
                {more.map((m) => (
                  <Link
                    key={m.href}
                    href={m.href}
                    onClick={closeAll}
                    className="block rounded-2xl px-4 py-3 text-sm"
                    style={{
                      background: isActive(m.href) ? "var(--accent)" : "var(--surface-2)",
                      color: isActive(m.href) ? "var(--accent-ink)" : "var(--text)",
                      fontWeight: isActive(m.href) ? 600 : 400,
                    }}
                  >
                    {m.label}
                  </Link>
                ))}
              </>
            )}
          </div>
        </div>
      )}

      {/* bar ikon-saja (tanpa teks), dengan tooltip + aria-label */}
      <nav
        className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full px-3 py-2 shadow-nav"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        <IconLink item={primary[0]} active={isActive(primary[0].href)} />
        <IconLink item={primary[1]} active={isActive(primary[1].href)} />

        <button
          onClick={() => setSheet(sheet === "input" ? null : "input")}
          className="mx-1 flex h-12 w-12 items-center justify-center rounded-full transition active:scale-95"
          style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
          aria-label="Input baru"
          title="Input baru"
        >
          <span className="transition-transform" style={{ transform: sheet === "input" ? "rotate(45deg)" : "none" }}>
            <PlusIcon />
          </span>
        </button>

        <IconLink item={primary[2]} active={isActive(primary[2].href)} />

        <button
          onClick={() => setSheet(sheet === "more" ? null : "more")}
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ color: moreActive || sheet === "more" ? "var(--text)" : "var(--muted)" }}
          aria-label="Lainnya"
          title="Lainnya"
        >
          <MoreIcon />
        </button>
      </nav>
    </>
  );
}

function IconLink({
  item,
  active,
}: {
  item: { href: string; label: string; icon: (p: { active?: boolean }) => JSX.Element };
  active: boolean;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className="flex h-10 w-10 items-center justify-center rounded-full"
      style={{ color: active ? "var(--text)" : "var(--muted)" }}
      aria-label={item.label}
      title={item.label}
    >
      <Icon active={active} />
    </Link>
  );
}

function base(active?: boolean) {
  return {
    width: 24,
    height: 24,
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
