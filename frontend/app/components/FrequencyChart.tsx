"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import { GridReading } from "../hooks/useGridSocket";

interface FrequencyChartProps {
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
  const hz = payload[0]?.value;

  let statusColor = "#37F4B5";
  let statusLabel = "NORMAL";
  if (hz < 48.75) { statusColor = "#FF0000"; statusLabel = "EMERGENCY"; }
  else if (hz < 49.0)  { statusColor = "#F44137"; statusLabel = "CRITICAL";  }
  else if (hz < 49.5)  { statusColor = "#F4C137"; statusLabel = "WARNING";   }
  else if (hz < 49.75) { statusColor = "#FEF08A"; statusLabel = "WATCH";     }

  return (
    <div className="bg-grid-dark border border-grid-muted rounded-lg p-3 font-mono">
      <p className="text-grid-ice/50 text-xs mb-1">{label}</p>
      <p className="text-sm font-bold" style={{ color: statusColor }}>
        {hz?.toFixed(3)} Hz
      </p>
      <p className="text-xs font-bold mt-1" style={{ color: statusColor }}>
        {statusLabel}
      </p>
    </div>
  );
};

export default function FrequencyChart({ readings }: FrequencyChartProps) {
  const data = readings.map((r) => ({
    time: formatTime(r.timestamp),
    frequency: r.frequency_hz,
  }));

  // Dynamic Y axis domain with padding
  const frequencies = readings.map((r) => r.frequency_hz);
  const minHz = frequencies.length ? Math.min(...frequencies) : 48.5;
  const maxHz = frequencies.length ? Math.max(...frequencies) : 51.0;
  const yMin = Math.max(48.0, minHz - 0.2);
  const yMax = Math.min(51.5, maxHz + 0.2);

  return (
    <div className="bg-grid-teal/20 border border-grid-muted rounded-xl p-4 flex flex-col gap-3">

      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-grid-ice/60 text-xs font-mono uppercase tracking-widest">
          Frequency Trend
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-px bg-red-400" />
            <span className="text-grid-ice/30 text-xs font-mono">Critical 49.0</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-px bg-grid-warning" />
            <span className="text-grid-ice/30 text-xs font-mono">Warning 49.5</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-px bg-grid-mint" />
            <span className="text-grid-ice/30 text-xs font-mono">Hz</span>
          </div>
        </div>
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
          <LineChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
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
              tickFormatter={(v) => v.toFixed(2)}
            />

            <Tooltip content={<CustomTooltip />} />

            {/* Threshold reference lines */}
            <ReferenceLine
              y={49.75}
              stroke="#FEF08A"
              strokeDasharray="4 4"
              strokeOpacity={0.4}
            />
            <ReferenceLine
              y={49.5}
              stroke="#F4C137"
              strokeDasharray="4 4"
              strokeOpacity={0.6}
            />
            <ReferenceLine
              y={49.0}
              stroke="#F44137"
              strokeDasharray="4 4"
              strokeOpacity={0.8}
            />
            <ReferenceLine
              y={50.0}
              stroke="#37F4B5"
              strokeDasharray="2 6"
              strokeOpacity={0.3}
            />

            <Line
              type="monotone"
              dataKey="frequency"
              stroke="#37F4B5"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#37F4B5", stroke: "#021F21", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}