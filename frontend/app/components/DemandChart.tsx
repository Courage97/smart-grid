"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { GridReading } from "../hooks/useGridSocket";

interface DemandChartProps {
  readings: GridReading[];
}

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString("en-NG", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  const gen = payload.find((p: any) => p.dataKey === "generation")?.value;
  const demand = payload.find((p: any) => p.dataKey === "demand")?.value;
  const deficit = gen && demand ? gen - demand : null;

  return (
    <div className="bg-grid-dark border border-grid-muted rounded-lg p-3 font-mono">
      <p className="text-grid-ice/50 text-xs mb-2">{label}</p>
      <p className="text-xs" style={{ color: "#37F4B5" }}>
        Gen: <span className="font-bold">{gen?.toFixed(0)} MW</span>
      </p>
      <p className="text-xs" style={{ color: "#F4C137" }}>
        Demand: <span className="font-bold">{demand?.toFixed(0)} MW</span>
      </p>
      {deficit !== null && (
        <p className={`text-xs mt-1 font-bold ${deficit >= 0 ? "text-grid-mint" : "text-grid-critical"}`}>
          {deficit >= 0 ? `Surplus: +${deficit.toFixed(0)} MW` : `Deficit: ${deficit.toFixed(0)} MW`}
        </p>
      )}
    </div>
  );
};

const CustomLegend = () => (
  <div className="flex items-center gap-4 justify-end mt-1">
    <div className="flex items-center gap-1.5">
      <div className="w-3 h-2 rounded-sm bg-grid-mint opacity-70" />
      <span className="text-grid-ice/50 text-xs font-mono">Generation</span>
    </div>
    <div className="flex items-center gap-1.5">
      <div className="w-3 h-2 rounded-sm bg-grid-warning opacity-70" />
      <span className="text-grid-ice/50 text-xs font-mono">Demand</span>
    </div>
  </div>
);

export default function DemandChart({ readings }: DemandChartProps) {
  const data = readings.map((r) => ({
    time: formatTime(r.timestamp),
    generation: r.generation_mw,
    demand: r.demand_mw,
  }));

  const allValues = readings.flatMap((r) => [r.generation_mw, r.demand_mw]);
  const minVal = allValues.length ? Math.min(...allValues) : 2000;
  const maxVal = allValues.length ? Math.max(...allValues) : 5000;
  const yMin = Math.max(0, minVal - 200);
  const yMax = maxVal + 200;

  return (
    <div className="bg-grid-teal/20 border border-grid-muted rounded-xl p-4 flex flex-col gap-3">

      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-grid-ice/60 text-xs font-mono uppercase tracking-widest">
          Generation vs Demand
        </span>
        <CustomLegend />
      </div>

      {/* Chart */}
      {readings.length === 0 ? (
        <div className="h-48 flex items-center justify-center">
          <span className="text-grid-ice/30 text-xs font-mono animate-pulse">
            Waiting for data...
          </span>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -10, bottom: 5 }}>
            <defs>
              <linearGradient id="genGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#37F4B5" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#37F4B5" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="demandGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#F4C137" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#F4C137" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="#0A3B40" />

            <XAxis
              dataKey="time"
              tick={{ fill: "#E6FEFF50", fontSize: 10, fontFamily: "monospace" }}
              tickLine={false}
              axisLine={{ stroke: "#0A3B40" }}
              interval="preserveStartEnd"
            />

            <YAxis
              domain={[yMin, yMax]}
              tick={{ fill: "#E6FEFF50", fontSize: 10, fontFamily: "monospace" }}
              tickLine={false}
              axisLine={{ stroke: "#0A3B40" }}
              tickFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
            />

            <Tooltip content={<CustomTooltip />} />

            <Area
              type="monotone"
              dataKey="generation"
              stroke="#37F4B5"
              strokeWidth={2}
              fill="url(#genGradient)"
              dot={false}
              activeDot={{ r: 4, fill: "#37F4B5", stroke: "#021F21", strokeWidth: 2 }}
              isAnimationActive={false}
            />

            <Area
              type="monotone"
              dataKey="demand"
              stroke="#F4C137"
              strokeWidth={2}
              fill="url(#demandGradient)"
              dot={false}
              activeDot={{ r: 4, fill: "#F4C137", stroke: "#021F21", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}