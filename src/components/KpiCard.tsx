import { formatPercent } from "@/lib/format";

export default function KpiCard({
  label,
  value,
  delta,
  hint,
  accent = false,
}: {
  label: string;
  value: string;
  delta?: number | null;
  hint?: string;
  accent?: boolean;
}) {
  return (
    <div
      className="card"
      style={accent ? { background: "var(--accent)", color: "var(--accent-ink)" } : undefined}
    >
      <div className="kpi-label" style={accent ? { color: "var(--accent-ink)", opacity: 0.7 } : undefined}>
        {label}
      </div>
      <div className="kpi-value mt-1">{value}</div>
      {delta !== undefined && (
        delta === null ? (
          <div className="mt-1 text-xs font-medium" style={{ color: accent ? "var(--accent-ink)" : "var(--muted)", opacity: 0.8 }}>
            baru · belum ada pembanding
          </div>
        ) : (
          <div
            className={`mt-1 text-xs font-medium ${
              accent
                ? ""
                : delta >= 0
                  ? "text-green-600 dark:text-green-400"
                  : "text-red-600 dark:text-red-400"
            }`}
          >
            {formatPercent(delta)} vs lalu
          </div>
        )
      )}
      {hint && (
        <div className="mt-1 text-xs" style={{ color: accent ? "var(--accent-ink)" : "var(--muted)", opacity: 0.7 }}>
          {hint}
        </div>
      )}
    </div>
  );
}
