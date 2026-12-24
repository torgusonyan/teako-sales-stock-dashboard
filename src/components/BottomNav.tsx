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
  { href: "/log-audit", label: "Log Audit" },
  { href: "/produk", label: "Kelola Produk" },
  { href: "/material", label: "Kelola Stok" },
  { href: "/biaya", label: "Kelola Biaya Operasional" },
  { href: "/kategori", label: "Kelola Kategori" },
  { href: "/addon", label: "Kelola Add-on" },
  { href: "/panduan", label: "Panduan" },
  { href: "/admin", label: "Admin" },
];

const inputOptions = [
  { href: "/input-penjualan", label: "Input Penjualan", Icon: SalesIcon },
  { href: "/input-stok", label: "Input Stok", Icon: BoxIcon },
  { href: "/koreksi-stok", label: "Koreksi Stok", Icon: BoxIcon },
  { href: "/input-biaya", label: "Input Biaya Operasional", Icon: ReceiptIcon },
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
                {inputOptions.map((o) => {
                  const Icon = o.Icon;
                  return (
                    <Link
                      key={o.href}
                      href={o.href}
                      onClick={closeAll}
                      className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm"
                      style={{ background: "var(--surface-2)", color: "var(--text)" }}
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-full"
                        style={{ background: "var(--accent)", color: "var(--accent-ink)" }}
                      >
                        <Icon />
                      </span>
                      {o.label}
                    </Link>
                  );
                })}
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

// Ikon minimalis modern: stroke 2px, ujung membulat, bentuk sederhana.
function svg() {
  return {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
}
function HomeIcon({ active }: { active?: boolean }) {
  // rumah membulat; saat aktif diberi isian lembut
  return (
    <svg {...svg()}>
      <path d="M4 11.5 12 5l8 6.5" />
      <path d="M6 10.5V19a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-8.5" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.15 : 0} />
      <path d="M10 20v-4h4v4" />
    </svg>
  );
}
function SalesIcon({ active }: { active?: boolean }) {
  // grafik batang naik (penjualan)
  return (
    <svg {...svg()}>
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-6" />
      <path d="M3 20h18" />
      {active && <circle cx="10" cy="4" r="1.6" fill="currentColor" stroke="none" />}
    </svg>
  );
}
function BoxIcon({ active }: { active?: boolean }) {
  // kotak/paket stok
  return (
    <svg {...svg()}>
      <path d="M4 7.5 12 4l8 3.5v9L12 20 4 16.5v-9Z" fill={active ? "currentColor" : "none"} fillOpacity={active ? 0.12 : 0} />
      <path d="M4 7.5 12 11l8-3.5" />
      <path d="M12 11v9" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg {...svg()} strokeWidth={2.4}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
function ReceiptIcon() {
  // struk/nota untuk biaya operasional
  return (
    <svg {...svg()}>
      <path d="M6 3h12v18l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3L6 21V3Z" />
      <path d="M9 8h6M9 12h6" />
    </svg>
  );
}
function MoreIcon() {
  // grid 4 titik (lebih modern dari 3 titik)
  return (
    <svg viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
      <circle cx="7" cy="7" r="1.8" />
      <circle cx="17" cy="7" r="1.8" />
      <circle cx="7" cy="17" r="1.8" />
      <circle cx="17" cy="17" r="1.8" />
    </svg>
  );
}
