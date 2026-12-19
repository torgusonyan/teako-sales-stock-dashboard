"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Ringkasan KPI", icon: "📊" },
  { href: "/penjualan", label: "Dashboard Penjualan", icon: "💰" },
  { href: "/stok", label: "Dashboard Stok", icon: "📦" },
  { href: "/log-penjualan", label: "Log Penjualan", icon: "🧾" },
  { href: "/log-stok", label: "Log Mutasi Stok", icon: "📋" },
  { href: "/input-penjualan", label: "Input Penjualan", icon: "➕" },
  { href: "/input-stok", label: "Input Stok", icon: "➕" },
  { href: "/produk", label: "Kelola Produk", icon: "🏷️" },
  { href: "/material", label: "Kelola Material", icon: "🧱" },
  { href: "/admin", label: "Admin", icon: "⚙️" },
];

export default function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="w-60 shrink-0 border-r" style={{ borderColor: "var(--border)" }}>
      <div className="p-4">
        <div className="text-lg font-bold text-brand-accent">UMKM Dashboard</div>
        <div className="text-xs" style={{ color: "var(--muted)" }}>
          Penjualan &amp; Stok Material
        </div>
      </div>
      <nav className="flex flex-col gap-1 px-2">
        {nav.map((item) => {
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm ${
                active ? "bg-brand text-white" : "hover:bg-black/5 dark:hover:bg-white/5"
              }`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
