"use client";

import { GridReading, GridAlert, ConnectionStatus } from "../hooks/useGridSocket";

interface StatusBarProps {
  latestReading: GridReading | null;
  alerts: GridAlert[];
  connectionStatus: ConnectionStatus;
}

function getFrequencyStatus(hz: number | null) {
  if (!hz) return { label: "NO DATA", color: "text-grid-ice", bg: "bg-grid-muted" };
  if (hz < 48.75) return { label: "EMERGENCY", color: "text-red-400", bg: "bg-red-900/30" };
  if (hz < 49.0)  return { label: "CRITICAL",  color: "text-grid-critical", bg: "bg-red-900/20" };
  if (hz < 49.5)  return { label: "WARNING",   color: "text-grid-warning", bg: "bg-yellow-900/20" };
  if (hz < 49.75) return { label: "WATCH",     color: "text-yellow-300", bg: "bg-yellow-900/10" };
  return           { label: "NORMAL",           color: "text-grid-mint", bg: "bg-grid-teal/30" };
}

function getConnectionDot(status: ConnectionStatus) {
  switch (status) {
    case "connected":    return "bg-grid-mint animate-pulse-slow";
    case "connecting":   return "bg-yellow-400 animate-pulse";
    case "reconnecting": return "bg-grid-warning animate-pulse";
    case "disconnected": return "bg-grid-critical";
  }
}

export default function StatusBar({
  latestReading,
  alerts,
  connectionStatus,
}: StatusBarProps) {
  const hz = latestReading?.frequency_hz ?? null;
  const freqStatus = getFrequencyStatus(hz);
  const criticalCount = alerts.filter(
    (a) => a.severity === "CRITICAL" || a.severity === "EMERGENCY"
  ).length;

  return (
    <div className="w-full bg-grid-teal/40 border-b border-grid-muted px-4 py-3">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">

        {/* Left — Branding */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${getConnectionDot(connectionStatus)}`} />
            <span className="text-grid-mint font-mono font-bold text-sm tracking-widest uppercase">
              SmartGrid
            </span>
          </div>
          <span className="text-grid-muted text-xs hidden sm:block">|</span>
          <span className="text-grid-ice/50 text-xs hidden sm:block font-mono">
            Nigeria Grid Monitor
          </span>
        </div>

        {/* Center — Frequency */}
        <div className={`flex items-center gap-3 px-4 py-1.5 rounded-full border border-grid-muted ${freqStatus.bg}`}>
          <span className="text-grid-ice/60 text-xs font-mono uppercase tracking-wider">
            Frequency
          </span>
          <span className={`text-lg font-bold font-mono ${freqStatus.color}`}>
            {hz !== null ? `${hz.toFixed(3)} Hz` : "---"}
          </span>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
            freqStatus.label === "NORMAL"
              ? "border-grid-mint/30 text-grid-mint"
              : freqStatus.label === "WATCH"
              ? "border-yellow-300/30 text-yellow-300"
              : freqStatus.label === "WARNING"
              ? "border-grid-warning/30 text-grid-warning"
              : "border-grid-critical/30 text-grid-critical"
          }`}>
            {freqStatus.label}
          </span>
        </div>

        {/* Right — Connection + Alerts */}
        <div className="flex items-center gap-4">
          {criticalCount > 0 && (
            <div className="flex items-center gap-1.5 bg-red-900/30 border border-grid-critical/30 px-3 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-grid-critical animate-blink" />
              <span className="text-grid-critical text-xs font-mono font-bold">
                {criticalCount} CRITICAL
              </span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${getConnectionDot(connectionStatus)}`} />
            <span className="text-grid-ice/60 text-xs font-mono capitalize">
              {connectionStatus}
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}