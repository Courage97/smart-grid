"use client";

interface MetricCardProps {
  label: string;
  value: string | number | null;
  unit: string;
  status?: "normal" | "watch" | "warning" | "critical" | "emergency";
  subtext?: string;
  icon?: string;
}

const statusStyles = {
  normal:    { border: "border-grid-mint/20",    text: "text-grid-mint",     bg: "bg-grid-mint/5"     },
  watch:     { border: "border-yellow-300/20",   text: "text-yellow-300",    bg: "bg-yellow-300/5"    },
  warning:   { border: "border-grid-warning/30", text: "text-grid-warning",  bg: "bg-grid-warning/5"  },
  critical:  { border: "border-grid-critical/30",text: "text-grid-critical", bg: "bg-grid-critical/5" },
  emergency: { border: "border-red-400/40",      text: "text-red-400",       bg: "bg-red-400/10"      },
};

export default function MetricCard({
  label,
  value,
  unit,
  status = "normal",
  subtext,
  icon,
}: MetricCardProps) {
  const styles = statusStyles[status];

  return (
    <div className={`
      relative rounded-xl border ${styles.border} ${styles.bg}
      bg-grid-teal/20 p-4 flex flex-col gap-2
      transition-all duration-300
    `}>
      {/* Label */}
      <div className="flex items-center justify-between">
        <span className="text-grid-ice/50 text-xs font-mono uppercase tracking-widest">
          {icon && <span className="mr-1">{icon}</span>}
          {label}
        </span>
        {status !== "normal" && (
          <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full
            border ${styles.border} ${styles.text}`}>
            {status.toUpperCase()}
          </span>
        )}
      </div>

      {/* Value */}
      <div className="flex items-end gap-2">
        <span className={`text-3xl font-bold font-mono ${styles.text}`}>
          {value !== null && value !== undefined ? value : "---"}
        </span>
        <span className="text-grid-ice/40 text-sm font-mono mb-1">
          {unit}
        </span>
      </div>

      {/* Subtext */}
      {subtext && (
        <span className="text-grid-ice/40 text-xs font-mono">
          {subtext}
        </span>
      )}

      {/* Status glow effect for critical/emergency */}
      {(status === "critical" || status === "emergency") && (
        <div className="absolute inset-0 rounded-xl border border-grid-critical/20 animate-pulse-slow pointer-events-none" />
      )}
    </div>
  );
}