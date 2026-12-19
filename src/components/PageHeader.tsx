"use client";

import { useRouter } from "next/navigation";
import ThemeToggle from "./ThemeToggle";

export default function PageHeader({
  title,
  showBack = false,
  action,
}: {
  title: string;
  showBack?: boolean;
  action?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="mb-4 flex items-center gap-2">
      {showBack ? (
        <button
          onClick={() => router.back()}
          className="flex h-10 w-10 items-center justify-center rounded-full"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
          aria-label="Kembali"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
      ) : (
        <div className="h-10 w-10" />
      )}
      <h1 className="flex-1 text-center text-lg font-semibold">{title}</h1>
      <div className="flex h-10 items-center justify-end gap-1">
        {action ?? <ThemeToggle />}
      </div>
    </div>
  );
}
