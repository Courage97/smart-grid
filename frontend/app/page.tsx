"use client";

import { useState, useCallback } from "react";
import { useGridSocket } from "./hooks/useGridSocket";
import StatusBar from "./components/StatusBar";
import MetricCard from "./components/MetricCard";
import FrequencyChart from "./components/FrequencyChart";
import DemandChart from "./components/DemandChart";
import AlertLog from "./components/AlertLog";
import ThresholdPanel from "./components/ThresholdPanel";
import OperatorToolbar from "./components/OperatorToolbar";
import {
  LineChart, Line, AreaChart, Area,
  XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, ResponsiveContainer,
} from "recharts";

// ── Colour tokens ─────────────────────────────────────────────────────
const C = {
  mint:      "#37F4B5",
  teal:      "#014751",
  dark:      "#021F21",
  ice:       "#E6FEFF",
  warning:   "#F4C137",
  critical:  "#F44137",
  emergency: "#FF2D2D",
  muted:     "#0A3B40",
  panel:     "#031E20",
  border:    "#0D4A52",
};

// ── Helpers ───────────────────────────────────────────────────────────
function freqStatus(hz: number | null) {
  if (!hz) return { label: "NO DATA",   color: C.ice,      glow: "transparent" };
  if (hz < 48.75) return { label: "EMERGENCY", color: C.emergency, glow: C.emergency };
  if (hz < 49.0)  return { label: "CRITICAL",  color: C.critical,  glow: C.critical  };
  if (hz < 49.5)  return { label: "WARNING",   color: C.warning,   glow: C.warning   };
  if (hz < 49.75) return { label: "WATCH",     color: "#FEF08A",   glow: "#FEF08A"   };
  return               { label: "NORMAL",    color: C.mint,      glow: C.mint      };
}

function fmtTime(ts: string) {
  return new Date(ts).toLocaleTimeString("en-NG", { hour12: false });
}

function fmtShort(ts: string) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}:${String(d.getSeconds()).padStart(2,"0")}`;
}

// ── Radial Frequency Gauge ────────────────────────────────────────────
function FrequencyGauge({ hz }: { hz: number | null }) {
  const st = freqStatus(hz);
  const MIN_HZ = 48.0, MAX_HZ = 52.0, SWEEP = 220, START = 160;
  const cx = 120, cy = 115, r = 88;

  function pt(deg: number, radius = r) {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + radius * Math.cos(rad), y: cy + radius * Math.sin(rad) };
  }

  function arc(from: number, to: number, radius = r) {
    const s = pt(from, radius), e = pt(to, radius);
    const large = to - from > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${radius} ${radius} 0 ${large} 1 ${e.x} ${e.y}`;
  }

  const hzToAngle = (v: number) =>
    START + ((Math.min(Math.max(v, MIN_HZ), MAX_HZ) - MIN_HZ) / (MAX_HZ - MIN_HZ)) * SWEEP;

  const endAngle  = hz ? hzToAngle(hz) : START;
  const needlePt  = pt(endAngle, r - 10);

  const ticks = [
    { hz: 49.0,  color: C.critical, label: "49.0" },
    { hz: 49.5,  color: C.warning,  label: "49.5" },
    { hz: 49.75, color: "#FEF08A",  label: "49.75" },
    { hz: 50.0,  color: C.mint,     label: "50.0"  },
  ];

  return (
    <svg width={240} height={190} viewBox="0 0 240 190">
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="3" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="sglow">
          <feGaussianBlur stdDeviation="5" result="b"/>
          <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>

      {/* Track */}
      <path d={arc(START, START + SWEEP)} fill="none"
        stroke={C.muted} strokeWidth={7} strokeLinecap="round"/>

      {/* Value arc */}
      {hz && (
        <path d={arc(START, endAngle)} fill="none"
          stroke={st.color} strokeWidth={7} strokeLinecap="round"
          filter="url(#glow)"
          style={{ transition: "stroke 0.4s ease" }}/>
      )}

      {/* Threshold ticks */}
      {ticks.map(({ hz: thz, color, label }) => {
        const ang = hzToAngle(thz);
        const i = pt(ang, r - 16), o = pt(ang, r + 2), l = pt(ang, r + 16);
        return (
          <g key={thz}>
            <line x1={i.x} y1={i.y} x2={o.x} y2={o.y}
              stroke={color} strokeWidth={1.5} opacity={0.7}/>
            <text x={l.x} y={l.y} fill={color} fontSize={8}
              textAnchor="middle" dominantBaseline="middle"
              fontFamily="monospace" opacity={0.8}>
              {label}
            </text>
          </g>
        );
      })}

      {/* Needle */}
      {hz && (
        <circle cx={needlePt.x} cy={needlePt.y} r={5}
          fill={st.color} filter="url(#sglow)"
          style={{ transition: "all 0.5s ease" }}/>
      )}

      {/* Centre */}
      <text x={cx} y={cy - 8} textAnchor="middle"
        fill={st.color} fontSize={28} fontWeight="bold"
        fontFamily="monospace" filter="url(#glow)"
        style={{ transition: "fill 0.4s ease" }}>
        {hz ? hz.toFixed(3) : "---"}
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle"
        fill={`${C.ice}60`} fontSize={11} fontFamily="monospace">
        Hz
      </text>
      <text x={cx} y={cy + 32} textAnchor="middle"
        fill={st.color} fontSize={9} fontFamily="monospace"
        fontWeight="bold" letterSpacing={2}
        style={{ transition: "fill 0.4s ease" }}>
        {st.label}
      </text>
    </svg>
  );
}

// ── Spark line ────────────────────────────────────────────────────────
function Spark({ data, color, k }: { data: any[]; color: string; k: string }) {
  return (
    <ResponsiveContainer width="100%" height={32}>
      <LineChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
        <Line type="monotone" dataKey={k} stroke={color}
          strokeWidth={1.5} dot={false} isAnimationActive={false}/>
      </LineChart>
    </ResponsiveContainer>
  );
}

// ── Metric card ───────────────────────────────────────────────────────
function MCard({
  label, value, unit, status = "normal",
  subtext, spark, sparkKey, sparkColor, icon,
}: {
  label: string; value: string | number | null; unit: string;
  status?: string; subtext?: string;
  spark?: any[]; sparkKey?: string; sparkColor?: string; icon?: string;
}) {
  const palette: Record<string, { accent: string; border: string; bg: string }> = {
    normal:    { accent: C.mint,      border: "#37F4B520", bg: "#37F4B508" },
    watch:     { accent: "#FEF08A",   border: "#FEF08A20", bg: "#FEF08A08" },
    warning:   { accent: C.warning,   border: "#F4C13730", bg: "#F4C13708" },
    critical:  { accent: C.critical,  border: "#F4413730", bg: "#F4413712" },
    emergency: { accent: C.emergency, border: "#FF2D2D40", bg: "#FF2D2D12" },
  };
  const s = palette[status] || palette.normal;

  return (
    <div style={{
      background: s.bg, border: `1px solid ${s.border}`,
      borderRadius: 12, padding: "14px 16px",
      display: "flex", flexDirection: "column", gap: 6,
      position: "relative", overflow: "hidden",
      transition: "border-color 0.4s ease",
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ color: `${C.ice}55`, fontSize: 10,
          fontFamily: "monospace", textTransform: "uppercase", letterSpacing: 2 }}>
          {icon} {label}
        </span>
        {status !== "normal" && (
          <span style={{
            color: s.accent, fontSize: 9, fontFamily: "monospace",
            fontWeight: "bold", border: `1px solid ${s.border}`,
            borderRadius: 99, padding: "2px 8px", letterSpacing: 1,
          }}>
            {status.toUpperCase()}
          </span>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 6 }}>
        <span style={{
          color: s.accent, fontSize: 28, fontWeight: "bold",
          fontFamily: "monospace", lineHeight: 1,
          transition: "color 0.4s ease",
        }}>
          {value ?? "---"}
        </span>
        <span style={{ color: `${C.ice}35`, fontSize: 12,
          fontFamily: "monospace", marginBottom: 3 }}>
          {unit}
        </span>
      </div>
      {spark && spark.length > 2 && sparkKey && sparkColor && (
        <Spark data={spark} color={sparkColor} k={sparkKey}/>
      )}
      {subtext && (
        <span style={{ color: `${C.ice}35`, fontSize: 10, fontFamily: "monospace" }}>
          {subtext}
        </span>
      )}
      {(status === "critical" || status === "emergency") && (
        <div style={{
          position: "absolute", inset: 0, borderRadius: 12,
          border: `1px solid ${s.accent}25`,
          animation: "pulse 2s infinite", pointerEvents: "none",
        }}/>
      )}
    </div>
  );
}

// ── Freq tooltip ──────────────────────────────────────────────────────
function FreqTip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const hz = payload[0]?.value;
  const st = freqStatus(hz);
  return (
    <div style={{
      background: C.dark, border: `1px solid ${C.border}`,
      borderRadius: 8, padding: "8px 12px", fontFamily: "monospace",
    }}>
      <div style={{ color: st.color, fontSize: 14, fontWeight: "bold" }}>
        {hz?.toFixed(3)} Hz
      </div>
      <div style={{ color: st.color, fontSize: 9, letterSpacing: 1 }}>
        {st.label}
      </div>
    </div>
  );
}

// ── Demand tooltip ────────────────────────────────────────────────────
function DemandTip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const gen = payload.find((p: any) => p.dataKey === "gen")?.value;
  const dem = payload.find((p: any) => p.dataKey === "dem")?.value;
  const diff = gen && dem ? gen - dem : null;
  return (
    <div style={{
      background: C.dark, border: `1px solid ${C.border}`,
      borderRadius: 8, padding: "8px 12px", fontFamily: "monospace",
    }}>
      <div style={{ color: C.mint,    fontSize: 11 }}>Gen: <b>{gen?.toFixed(0)} MW</b></div>
      <div style={{ color: C.warning, fontSize: 11 }}>Dem: <b>{dem?.toFixed(0)} MW</b></div>
      {diff !== null && (
        <div style={{
          color: diff >= 0 ? C.mint : C.critical,
          fontSize: 10, marginTop: 4, fontWeight: "bold",
        }}>
          {diff >= 0
            ? `+${diff.toFixed(0)} MW surplus`
            : `${diff.toFixed(0)} MW deficit`}
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const {
    readings, alerts, latestReading, connectionStatus,
    thresholds, setThresholds,
    soundEnabled, setSoundEnabled,
    acknowledgeAlert, acknowledgeAll,
    clearAlerts, exportAlerts,
  } = useGridSocket();

  const [showThresholds, setShowThresholds] = useState(false);
  const [collapseActive, setCollapseActive] = useState(false);

  // ── Collapse simulator ──────────────────────────────────────────────
  const handleSimulateCollapse = useCallback(() => {
    setCollapseActive(true);
    setTimeout(() => setCollapseActive(false), 10000);
  }, []);

  const hz      = latestReading?.frequency_hz   ?? null;
  const gen     = latestReading?.generation_mw  ?? null;
  const dem     = latestReading?.demand_mw      ?? null;
  const vpu     = latestReading?.voltage_pu     ?? null;
  const surplus = gen && dem ? +gen - +dem : null;
  const st      = freqStatus(hz);

  const freqSt  = hz
    ? hz < 48.75 ? "emergency"
    : hz < 49.0  ? "critical"
    : hz < 49.5  ? "warning"
    : hz < 49.75 ? "watch"
    : "normal"
    : "normal";

  const genSt = gen && dem
    ? +gen < +dem        ? "critical"
    : +gen < +dem * 1.05 ? "warning"
    : "normal"
    : "normal";

  const voltSt = vpu && (vpu < 0.95 || vpu > 1.05) ? "warning" : "normal";
  const critCount  = alerts.filter(a =>
    a.severity === "CRITICAL" || a.severity === "EMERGENCY").length;
  const unackCount = alerts.filter(a => !a.acknowledged).length;

  const chartData = readings.map(r => ({
    t:   fmtTime(r.timestamp),
    hz:  r.frequency_hz,
    gen: r.generation_mw,
    dem: r.demand_mw,
  }));

  return (
    <div style={{
      minHeight: "100vh",
      background: C.dark,
      color: C.ice,
      fontFamily: "'JetBrains Mono', monospace",
      display: "flex",
      flexDirection: "column",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;600;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-track { background: ${C.dark}; }
        ::-webkit-scrollbar-thumb { background: ${C.teal}; border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: ${C.mint}; }
        @keyframes pulse  { 0%,100%{opacity:1}  50%{opacity:0.4} }
        @keyframes blink  { 0%,100%{opacity:1}  50%{opacity:0}   }
        @keyframes slideIn{ from{opacity:0;transform:translateY(-6px)} to{opacity:1;transform:none} }
        @keyframes glow   { 0%,100%{box-shadow:0 0 8px ${C.critical}80} 50%{box-shadow:0 0 20px ${C.critical}} }
        .recharts-cartesian-grid-horizontal line,
        .recharts-cartesian-grid-vertical line { stroke: ${C.muted}; }
        .recharts-text tspan {
          fill: ${C.ice}60 !important;
          font-size: 10px;
          font-family: 'JetBrains Mono', monospace;
        }
      `}</style>

      {/* ── Top bar ── */}
      <header style={{
        background: `${C.panel}F0`,
        borderBottom: `1px solid ${C.border}`,
        padding: "10px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        backdropFilter: "blur(12px)",
        position: "sticky",
        top: 0,
        zIndex: 100,
      }}>
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%",
            background: C.mint, boxShadow: `0 0 8px ${C.mint}`,
            animation: "pulse 3s infinite" }}/>
          <span style={{ color: C.mint, fontWeight: "bold", fontSize: 13,
            letterSpacing: 4, textTransform: "uppercase" }}>
            SmartGrid
          </span>
          <span style={{ color: `${C.ice}20` }}>|</span>
          <span style={{ color: `${C.ice}35`, fontSize: 10, letterSpacing: 2 }}>
            NIGERIA NATIONAL GRID · NCC GWAGWALADA
          </span>
        </div>

        {/* Frequency pill */}
        <div style={{
          display: "flex", alignItems: "center", gap: 10,
          background: `${st.color}12`,
          border: `1px solid ${st.color}30`,
          borderRadius: 99, padding: "6px 18px",
          transition: "all 0.4s ease",
        }}>
          <span style={{ color: `${C.ice}50`, fontSize: 10, letterSpacing: 2 }}>FREQ</span>
          <span style={{
            color: st.color, fontSize: 17, fontWeight: "bold",
            transition: "color 0.4s ease",
          }}>
            {hz ? `${hz.toFixed(3)} Hz` : "---"}
          </span>
          <span style={{
            color: st.color, fontSize: 9, fontWeight: "bold",
            border: `1px solid ${st.color}40`,
            borderRadius: 99, padding: "2px 8px", letterSpacing: 1,
          }}>
            {st.label}
          </span>
        </div>

        {/* Right */}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {critCount > 0 && (
            <div style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "#F4413718",
              border: "1px solid #F4413740",
              borderRadius: 99, padding: "4px 12px",
              animation: "glow 2s infinite",
            }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%",
                background: C.critical, animation: "blink 1s infinite" }}/>
              <span style={{ color: C.critical, fontSize: 10,
                fontWeight: "bold", letterSpacing: 1 }}>
                {critCount} CRITICAL
              </span>
            </div>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{
              width: 6, height: 6, borderRadius: "50%",
              background: connectionStatus === "connected" ? C.mint : C.warning,
              animation: "pulse 2s infinite",
            }}/>
            <span style={{ color: `${C.ice}45`, fontSize: 10, letterSpacing: 1 }}>
              {connectionStatus === "connected" ? "LIVE" : connectionStatus.toUpperCase()}
            </span>
          </div>
        </div>
      </header>

      {/* ── Collapse warning banner ── */}
      {collapseActive && (
        <div style={{
          background: "#F4413712",
          borderBottom: `1px solid ${C.critical}`,
          padding: "8px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          animation: "slideIn 0.3s ease",
        }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%",
            background: C.critical, animation: "blink 0.5s infinite" }}/>
          <span style={{ color: C.critical, fontSize: 11,
            fontFamily: "monospace", fontWeight: "bold", letterSpacing: 2 }}>
            ⚡ COLLAPSE SIMULATION ACTIVE — Testing operator alert response
          </span>
          <div style={{ width: 8, height: 8, borderRadius: "50%",
            background: C.critical, animation: "blink 0.5s infinite" }}/>
        </div>
      )}

      {/* ── Main content ── */}
      <main style={{
        flex: 1,
        padding: "20px 24px",
        display: "flex",
        flexDirection: "column",
        gap: 16,
        maxWidth: 1400,
        margin: "0 auto",
        width: "100%",
      }}>

        {/* Page title */}
        <div style={{ display: "flex", alignItems: "center",
          justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div>
            <h1 style={{ color: C.ice, fontSize: 16, fontWeight: "bold",
              fontFamily: "monospace", letterSpacing: 2 }}>
              Grid Operations Dashboard
            </h1>
            <p style={{ color: `${C.ice}35`, fontSize: 10,
              fontFamily: "monospace", marginTop: 3 }}>
              Last updated: {latestReading ? fmtShort(latestReading.timestamp) : "---"}
              {" · "}{readings.length} readings · {alerts.length} alerts
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8,
            background: "#37F4B510",
            border: "1px solid #37F4B530",
            borderRadius: 99, padding: "5px 14px" }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%",
              background: connectionStatus === "connected" ? C.mint : C.warning,
              animation: "pulse 2s infinite" }}/>
            <span style={{ color: connectionStatus === "connected"
              ? C.mint : C.warning,
              fontSize: 10, fontFamily: "monospace", fontWeight: "bold" }}>
              {connectionStatus === "connected" ? "LIVE DATA" : connectionStatus.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Row 1 — Gauge + Metric Cards */}
        <div style={{
          display: "grid",
          gridTemplateColumns: "250px 1fr",
          gap: 16,
          alignItems: "start",
        }}>
          {/* Gauge */}
          <div style={{
            background: C.panel,
            border: `1px solid ${C.border}`,
            borderRadius: 16,
            padding: "18px 16px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 8,
          }}>
            <span style={{ color: `${C.ice}35`, fontSize: 9,
              letterSpacing: 3, textTransform: "uppercase" }}>
              Grid Frequency
            </span>
            <FrequencyGauge hz={hz}/>
            <div style={{ width: "100%", borderTop: `1px solid ${C.border}`,
              paddingTop: 10, display: "flex", flexDirection: "column", gap: 5 }}>
              {[
                { label: "Target",    value: "50.000 Hz",
                  color: C.mint },
                { label: "Deviation", value: hz ? `${(hz - 50 >= 0 ? "+" : "")}${(hz - 50).toFixed(3)} Hz` : "---",
                  color: hz && Math.abs(hz - 50) > 0.25 ? C.warning : C.mint },
                { label: "Readings",  value: `${readings.length} / 60`,
                  color: `${C.ice}50` },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: "flex",
                  justifyContent: "space-between" }}>
                  <span style={{ color: `${C.ice}35`,
                    fontSize: 9, fontFamily: "monospace" }}>{label}</span>
                  <span style={{ color, fontSize: 9,
                    fontFamily: "monospace", fontWeight: "bold" }}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Metric Cards */}
          <div style={{ display: "grid",
            gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
            <MCard label="Generation" value={gen ? (+gen).toLocaleString() : null}
              unit="MW" status={genSt} icon="⚡"
              subtext={surplus !== null
                ? surplus >= 0
                  ? `+${surplus.toFixed(0)} MW surplus`
                  : `${surplus.toFixed(0)} MW deficit`
                : undefined}
              spark={chartData} sparkKey="gen" sparkColor={C.mint}/>
            <MCard label="Demand" value={dem ? (+dem).toLocaleString() : null}
              unit="MW" status={genSt} icon="📊"
              subtext="Current system load"
              spark={chartData} sparkKey="dem" sparkColor={C.warning}/>
            <MCard label="Voltage" value={vpu?.toFixed(4)} unit="pu"
              status={voltSt} icon="🔌"
              subtext="Normal: 0.95 – 1.05 pu"
              spark={chartData.map(d => ({
                ...d, vpu: latestReading?.voltage_pu ?? 1,
              }))} sparkKey="vpu" sparkColor={C.mint}/>
            <MCard label="Grid Alerts" value={alerts.length} unit="total"
              status={critCount > 0 ? "critical" : "normal"} icon="🔔"
              subtext={`${critCount} critical · ${unackCount} unread`}/>
          </div>
        </div>

        {/* Row 2 — Charts */}
        <div style={{ display: "grid",
          gridTemplateColumns: "1fr 1fr", gap: 16 }}>

          {/* Frequency chart */}
          <div style={{ background: C.panel, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between",
              alignItems: "center", marginBottom: 12 }}>
              <span style={{ color: `${C.ice}55`, fontSize: 10,
                letterSpacing: 3, textTransform: "uppercase" }}>
                Frequency Trend
              </span>
              <div style={{ display: "flex", gap: 10 }}>
                {[
                  ["49.0", C.critical],
                  ["49.5", C.warning],
                  ["50.0", C.mint],
                ].map(([label, color]) => (
                  <div key={label} style={{ display: "flex",
                    alignItems: "center", gap: 4 }}>
                    <div style={{ width: 14, height: 1,
                      background: color, opacity: 0.7 }}/>
                    <span style={{ color: `${C.ice}35`,
                      fontSize: 9, fontFamily: "monospace" }}>
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {chartData.length < 2 ? (
              <div style={{ height: 180, display: "flex",
                alignItems: "center", justifyContent: "center" }}>
                <span style={{ color: `${C.ice}25`, fontSize: 11,
                  animation: "pulse 2s infinite" }}>
                  Collecting data...
                </span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={chartData}
                  margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.muted}/>
                  <XAxis dataKey="t" tick={{ fill: `${C.ice}45`, fontSize: 9 }}
                    tickLine={false} axisLine={false} interval="preserveStartEnd"/>
                  <YAxis domain={["auto", "auto"]}
                    tick={{ fill: `${C.ice}45`, fontSize: 9 }}
                    tickLine={false} axisLine={false}
                    tickFormatter={v => v.toFixed(1)}/>
                  <Tooltip content={<FreqTip/>}/>
                  <ReferenceLine y={thresholds.critical}
                    stroke={C.critical} strokeDasharray="3 3" strokeOpacity={0.7}/>
                  <ReferenceLine y={thresholds.warning}
                    stroke={C.warning} strokeDasharray="3 3" strokeOpacity={0.7}/>
                  <ReferenceLine y={thresholds.watch}
                    stroke="#FEF08A" strokeDasharray="3 3" strokeOpacity={0.4}/>
                  <ReferenceLine y={50.0}
                    stroke={C.mint} strokeDasharray="2 6" strokeOpacity={0.25}/>
                  <Line type="monotone" dataKey="hz" stroke={C.mint}
                    strokeWidth={2} dot={false} isAnimationActive={false}
                    activeDot={{ r: 4, fill: C.mint,
                      stroke: C.dark, strokeWidth: 2 }}/>
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Gen vs Demand chart */}
          <div style={{ background: C.panel, border: `1px solid ${C.border}`,
            borderRadius: 16, padding: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between",
              alignItems: "center", marginBottom: 12 }}>
              <span style={{ color: `${C.ice}55`, fontSize: 10,
                letterSpacing: 3, textTransform: "uppercase" }}>
                Generation vs Demand
              </span>
              <div style={{ display: "flex", gap: 10 }}>
                {[["Generation", C.mint], ["Demand", C.warning]].map(
                  ([label, color]) => (
                    <div key={label} style={{ display: "flex",
                      alignItems: "center", gap: 4 }}>
                      <div style={{ width: 10, height: 8, background: color,
                        opacity: 0.6, borderRadius: 2 }}/>
                      <span style={{ color: `${C.ice}35`,
                        fontSize: 9, fontFamily: "monospace" }}>
                        {label}
                      </span>
                    </div>
                  )
                )}
              </div>
            </div>
            {chartData.length < 2 ? (
              <div style={{ height: 180, display: "flex",
                alignItems: "center", justifyContent: "center" }}>
                <span style={{ color: `${C.ice}25`, fontSize: 11,
                  animation: "pulse 2s infinite" }}>
                  Collecting data...
                </span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={chartData}
                  margin={{ top: 4, right: 4, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"
                        stopColor={C.mint} stopOpacity={0.25}/>
                      <stop offset="95%"
                        stopColor={C.mint} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="dG" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"
                        stopColor={C.warning} stopOpacity={0.25}/>
                      <stop offset="95%"
                        stopColor={C.warning} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={C.muted}/>
                  <XAxis dataKey="t"
                    tick={{ fill: `${C.ice}45`, fontSize: 9 }}
                    tickLine={false} axisLine={false}
                    interval="preserveStartEnd"/>
                  <YAxis tick={{ fill: `${C.ice}45`, fontSize: 9 }}
                    tickLine={false} axisLine={false}
                    tickFormatter={v => `${(v / 1000).toFixed(1)}k`}/>
                  <Tooltip content={<DemandTip/>}/>
                  <Area type="monotone" dataKey="gen" stroke={C.mint}
                    strokeWidth={2} fill="url(#gG)" dot={false}
                    isAnimationActive={false}/>
                  <Area type="monotone" dataKey="dem" stroke={C.warning}
                    strokeWidth={2} fill="url(#dG)" dot={false}
                    isAnimationActive={false}/>
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Row 3 — Operator toolbar + Alert log + Grid info */}
        <div style={{ display: "grid",
          gridTemplateColumns: "1fr 300px", gap: 16 }}>

          {/* Left column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* Operator Toolbar */}
            <OperatorToolbar
              soundEnabled={soundEnabled}
              onSoundToggle={() => setSoundEnabled(!soundEnabled)}
              onOpenThresholds={() => setShowThresholds(true)}
              onSimulateCollapse={handleSimulateCollapse}
              onExportAlerts={exportAlerts}
              onAcknowledgeAll={acknowledgeAll}
              onClearAlerts={clearAlerts}
              alertCount={alerts.length}
              unacknowledgedCount={unackCount}
            />

            {/* Alert Log */}
            <AlertLog
              alerts={alerts}
              onAcknowledge={acknowledgeAlert}
              onAcknowledgeAll={acknowledgeAll}
              onClearAlerts={clearAlerts}
              onExportAlerts={exportAlerts}
            />
          </div>

          {/* Grid Info */}
          <div style={{
            background: C.panel,
            border: `1px solid ${C.border}`,
            borderRadius: 16,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}>
            <span style={{ color: `${C.ice}55`, fontSize: 10,
              letterSpacing: 3, textTransform: "uppercase" }}>
              Grid Status
            </span>

            {/* Status ring */}
            <div style={{
              display: "flex", flexDirection: "column",
              alignItems: "center", gap: 6,
              padding: "14px 0",
              background: `${st.color}10`,
              border: `1px solid ${st.color}25`,
              borderRadius: 10,
            }}>
              <div style={{
                width: 14, height: 14, borderRadius: "50%",
                background: st.color,
                boxShadow: `0 0 14px ${st.color}`,
                animation: "pulse 2s infinite",
              }}/>
              <span style={{ color: st.color, fontSize: 14,
                fontWeight: "bold", letterSpacing: 3 }}>
                {st.label}
              </span>
            </div>

            {/* Threshold reference */}
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: `${C.ice}30`, fontSize: 9,
                fontFamily: "monospace", letterSpacing: 2,
                marginBottom: 2 }}>
                ACTIVE THRESHOLDS
              </span>
              {[
                { label: "WATCH",     value: thresholds.watch,     color: "#FEF08A" },
                { label: "WARNING",   value: thresholds.warning,   color: C.warning },
                { label: "CRITICAL",  value: thresholds.critical,  color: C.critical },
                { label: "EMERGENCY", value: thresholds.emergency, color: C.emergency },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderBottom: `1px solid ${C.border}`,
                  paddingBottom: 4 }}>
                  <div style={{ display: "flex",
                    alignItems: "center", gap: 6 }}>
                    <div style={{ width: 5, height: 5,
                      borderRadius: "50%", background: color }}/>
                    <span style={{ color: `${C.ice}35`,
                      fontSize: 9, fontFamily: "monospace" }}>
                      {label}
                    </span>
                  </div>
                  <span style={{ color, fontSize: 9,
                    fontFamily: "monospace", fontWeight: "bold" }}>
                    &lt; {value} Hz
                  </span>
                </div>
              ))}
            </div>

            {/* Grid facts */}
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {[
                { label: "Grid",      value: "Nigeria National"   },
                { label: "Operator",  value: "TCN / NCC"          },
                { label: "Std Freq",  value: "50.00 Hz"           },
                { label: "Normal",    value: "49.75–50.25 Hz"     },
                { label: "Updated",   value: latestReading
                  ? fmtShort(latestReading.timestamp) : "---"     },
              ].map(({ label, value }) => (
                <div key={label} style={{ display: "flex",
                  justifyContent: "space-between",
                  borderBottom: `1px solid ${C.border}50`,
                  paddingBottom: 4 }}>
                  <span style={{ color: `${C.ice}30`,
                    fontSize: 9, fontFamily: "monospace" }}>
                    {label}
                  </span>
                  <span style={{ color: `${C.ice}65`,
                    fontSize: 9, fontFamily: "monospace",
                    fontWeight: "bold" }}>
                    {value}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick action */}
            <button
              onClick={() => setShowThresholds(true)}
              style={{
                marginTop: "auto",
                background: "#37F4B510",
                border: "1px solid #37F4B530",
                color: C.mint,
                borderRadius: 8,
                padding: "8px 12px",
                cursor: "pointer",
                fontFamily: "monospace",
                fontSize: 10,
                fontWeight: "bold",
                letterSpacing: 1,
                width: "100%",
                transition: "all 0.2s ease",
              }}
            >
              ⚙ Adjust Thresholds
            </button>
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer style={{
        borderTop: `1px solid ${C.border}`,
        padding: "16px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 12,
        background: C.panel,
      }}>
        {/* Left — brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%",
            background: C.mint, boxShadow: `0 0 6px ${C.mint}` }}/>
          <span style={{ color: C.mint, fontSize: 11,
            fontFamily: "monospace", fontWeight: "bold",
            letterSpacing: 3, textTransform: "uppercase" }}>
            SmartGrid MVP
          </span>
          <span style={{ color: `${C.ice}20` }}>·</span>
          <span style={{ color: `${C.ice}30`, fontSize: 10,
            fontFamily: "monospace" }}>
            v1.0.0
          </span>
        </div>

        {/* Centre — developer credit */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: `${C.ice}30`, fontSize: 10,
            fontFamily: "monospace" }}>
            Developed by
          </span>
          <span style={{
            color: C.mint,
            fontSize: 11,
            fontFamily: "monospace",
            fontWeight: "bold",
            letterSpacing: 1,
            borderBottom: `1px solid ${C.mint}40`,
            paddingBottom: 1,
          }}>
            Courage World Academy
          </span>
        </div>

        {/* Right — system info */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ color: `${C.ice}25`, fontSize: 9,
            fontFamily: "monospace" }}>
            Nigeria Grid Monitor · TCN / NERC Standards
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <div style={{
              width: 5, height: 5, borderRadius: "50%",
              background: connectionStatus === "connected"
                ? C.mint : C.warning,
              animation: "pulse 3s infinite",
            }}/>
            <span style={{
              color: connectionStatus === "connected"
                ? `${C.mint}70` : `${C.warning}70`,
              fontSize: 9, fontFamily: "monospace",
            }}>
              {connectionStatus === "connected"
                ? "All systems operational"
                : connectionStatus.toUpperCase()}
            </span>
          </div>
        </div>
      </footer>

      {/* ── Threshold Panel Modal ── */}
      {showThresholds && (
        <ThresholdPanel
          thresholds={thresholds}
          onUpdate={setThresholds}
          onClose={() => setShowThresholds(false)}
        />
      )}
    </div>
  );
}