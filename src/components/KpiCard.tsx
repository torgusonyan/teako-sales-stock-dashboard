import { formatPercent } from "@/lib/format";

export default function KpiCard({
  label,
  value,
  delta,
  hint,
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
}) {
  return (
    <div className="panel p-4">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value mt-1">{value}</div>
      {delta !== undefined && (
        <div
          className={`mt-1 text-xs font-medium ${
            delta >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"
          }`}
        >
          {formatPercent(delta)} vs periode lalu
        </div>
      )}
      {hint && (
        <div className="mt-1 text-xs" style={{ color: "var(--muted)" }}>
          {hint}
        </div>
      )}
    </div>
  );
}
