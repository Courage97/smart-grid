"use client";

import { useState } from "react";
import { GridAlert } from "../hooks/useGridSocket";

interface AlertLogProps {
  alerts: GridAlert[];
  onAcknowledge: (id: string) => void;
  onAcknowledgeAll: () => void;
  onClearAlerts: () => void;
  onExportAlerts: () => void;
}

type FilterLevel = "ALL" | "EMERGENCY" | "CRITICAL" | "WARNING" | "WATCH";

const SEVERITY_STYLES = {
  EMERGENCY: {
    color: "#FF2D2D", border: "#FF2D2D30",
    bg: "#FF2D2D10", dot: "#FF2D2D",
  },
  CRITICAL: {
    color: "#F44137", border: "#F4413730",
    bg: "#F4413708", dot: "#F44137",
  },
  WARNING: {
    color: "#F4C137", border: "#F4C13730",
    bg: "#F4C13708", dot: "#F4C137",
  },
  WATCH: {
    color: "#FEF08A", border: "#FEF08A20",
    bg: "#FEF08A05", dot: "#FEF08A",
  },
};

const TYPE_LABEL: Record<string, string> = {
  LOW_FREQUENCY:      "FREQ",
  GENERATION_DEFICIT: "GEN",
  RATE_OF_CHANGE:     "ROC",
};

function fmtTime(ts: string) {
  return new Date(ts).toLocaleTimeString("en-NG", {
    hour: "2-digit", minute: "2-digit",
    second: "2-digit", hour12: false,
  });
}

// ── Single Alert Row ──────────────────────────────────────────────────
function AlertRow({
  alert,
  onAcknowledge,
}: {
  alert: GridAlert;
  onAcknowledge: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const s = SEVERITY_STYLES[alert.severity] || SEVERITY_STYLES.WATCH;
  const isActive = !alert.acknowledged;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        padding: "10px 12px",
        borderRadius: 8,
        border: `1px solid ${isActive ? s.border : "#0D4A5250"}`,
        background: isActive ? s.bg : "transparent",
        opacity: alert.acknowledged ? 0.5 : 1,
        transition: "all 0.3s ease",
        animation: isActive ? "slideIn 0.3s ease" : "none",
      }}
    >
      {/* Severity dot */}
      <div style={{
        width: 7, height: 7,
        borderRadius: "50%",
        background: isActive ? s.dot : "#E6FEFF20",
        marginTop: 4,
        flexShrink: 0,
        boxShadow: isActive ? `0 0 6px ${s.dot}` : "none",
        animation: isActive && (
          alert.severity === "CRITICAL" ||
          alert.severity === "EMERGENCY"
        ) ? "blink 1s infinite" : "none",
      }}/>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          flexWrap: "wrap",
          marginBottom: 2,
        }}>
          <span style={{
            color: isActive ? s.color : "#E6FEFF30",
            fontSize: 10,
            fontWeight: "bold",
            fontFamily: "monospace",
          }}>
            {alert.severity}
          </span>
          <span style={{
            color: "#E6FEFF30",
            fontSize: 9,
            fontFamily: "monospace",
            background: "#0A3B4080",
            padding: "1px 6px",
            borderRadius: 4,
          }}>
            {TYPE_LABEL[alert.type] || alert.type}
          </span>
          {alert.acknowledged && (
            <span style={{
              color: "#37F4B560",
              fontSize: 9,
              fontFamily: "monospace",
              border: "1px solid #37F4B530",
              borderRadius: 4,
              padding: "1px 6px",
            }}>
              ✓ ACK {alert.acknowledgedAt ? fmtTime(alert.acknowledgedAt) : ""}
            </span>
          )}
        </div>

        <p style={{
          color: isActive ? "#E6FEFF80" : "#E6FEFF30",
          fontSize: 10,
          fontFamily: "monospace",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          marginBottom: 2,
        }}>
          {alert.message}
        </p>

        <span style={{
          color: "#E6FEFF25",
          fontSize: 9,
          fontFamily: "monospace",
        }}>
          {fmtTime(alert.timestamp)}
        </span>
      </div>

      {/* Right side — value + ack button */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        gap: 6,
        flexShrink: 0,
      }}>
        <span style={{
          color: isActive ? s.color : "#E6FEFF20",
          fontSize: 12,
          fontWeight: "bold",
          fontFamily: "monospace",
        }}>
          {Number(alert.value).toFixed(2)}
        </span>

        {/* Acknowledge button — only show on hover + unacknowledged */}
        {!alert.acknowledged && hovered && (
          <button
            onClick={() => onAcknowledge(alert.id)}
            style={{
              background: "#37F4B515",
              border: "1px solid #37F4B540",
              color: "#37F4B5",
              fontSize: 9,
              fontFamily: "monospace",
              fontWeight: "bold",
              borderRadius: 6,
              padding: "3px 8px",
              cursor: "pointer",
              letterSpacing: 1,
              whiteSpace: "nowrap",
              transition: "all 0.2s ease",
            }}
          >
            ACK
          </button>
        )}
      </div>
    </div>
  );
}

// ── Alert Log ────────────────────────────────────────────────────────
export default function AlertLog({
  alerts,
  onAcknowledge,
  onAcknowledgeAll,
  onClearAlerts,
  onExportAlerts,
}: AlertLogProps) {
  const [filter, setFilter] = useState<FilterLevel>("ALL");

  const filtered = filter === "ALL"
    ? alerts
    : alerts.filter(a => a.severity === filter);

  const counts = {
    ALL:       alerts.length,
    EMERGENCY: alerts.filter(a => a.severity === "EMERGENCY").length,
    CRITICAL:  alerts.filter(a => a.severity === "CRITICAL").length,
    WARNING:   alerts.filter(a => a.severity === "WARNING").length,
    WATCH:     alerts.filter(a => a.severity === "WATCH").length,
  };

  const unackCount = alerts.filter(a => !a.acknowledged).length;

  const filterTabs: {
    key: FilterLevel;
    color: string;
  }[] = [
    { key: "ALL",       color: "#E6FEFF60" },
    { key: "EMERGENCY", color: "#FF2D2D"   },
    { key: "CRITICAL",  color: "#F44137"   },
    { key: "WARNING",   color: "#F4C137"   },
    { key: "WATCH",     color: "#FEF08A"   },
  ];

  return (
    <div style={{
      background: "#031E20",
      border: "1px solid #0D4A52",
      borderRadius: 16,
      padding: 16,
      display: "flex",
      flexDirection: "column",
      gap: 12,
      height: "100%",
    }}>

      {/* Header */}
      <div style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 8,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{
            color: "#E6FEFF60",
            fontSize: 10,
            fontFamily: "monospace",
            letterSpacing: 3,
            textTransform: "uppercase",
          }}>
            Alert Log
          </span>
          {unackCount > 0 && (
            <span style={{
              background: "#F4413720",
              border: "1px solid #F4413740",
              color: "#F44137",
              fontSize: 9,
              fontFamily: "monospace",
              fontWeight: "bold",
              borderRadius: 99,
              padding: "2px 8px",
              animation: "pulse 2s infinite",
            }}>
              {unackCount} unread
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: 6 }}>
          {[
            {
              label: "Ack All", onClick: onAcknowledgeAll,
              color: "#37F4B5", show: unackCount > 0,
            },
            {
              label: "Export",  onClick: onExportAlerts,
              color: "#E6FEFF60", show: alerts.length > 0,
            },
            {
              label: "Clear",   onClick: onClearAlerts,
              color: "#F44137", show: alerts.length > 0,
            },
          ].filter(b => b.show).map(({ label, onClick, color }) => (
            <button
              key={label}
              onClick={onClick}
              style={{
                background: "transparent",
                border: `1px solid ${color}30`,
                color,
                fontSize: 9,
                fontFamily: "monospace",
                fontWeight: "bold",
                borderRadius: 6,
                padding: "4px 10px",
                cursor: "pointer",
                letterSpacing: 1,
                transition: "all 0.2s ease",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter tabs */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {filterTabs.map(({ key, color }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            style={{
              background: filter === key ? `${color}15` : "transparent",
              border: `1px solid ${filter === key ? color : "#0D4A52"}`,
              color: filter === key ? color : "#E6FEFF30",
              fontSize: 9,
              fontFamily: "monospace",
              fontWeight: "bold",
              borderRadius: 6,
              padding: "4px 10px",
              cursor: "pointer",
              transition: "all 0.2s ease",
              letterSpacing: 1,
            }}
          >
            {key} {counts[key] > 0 ? `(${counts[key]})` : ""}
          </button>
        ))}
      </div>

      {/* Alert list */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        gap: 6,
        overflowY: "auto",
        maxHeight: 280,
        paddingRight: 2,
      }}>
        {filtered.length === 0 ? (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "24px 0",
            justifyContent: "center",
          }}>
            <div style={{
              width: 6, height: 6,
              borderRadius: "50%",
              background: "#37F4B5",
              animation: "pulse 3s infinite",
            }}/>
            <span style={{
              color: "#37F4B560",
              fontSize: 11,
              fontFamily: "monospace",
            }}>
              {filter === "ALL"
                ? "Grid stable — no alerts"
                : `No ${filter} alerts`}
            </span>
          </div>
        ) : (
          filtered.map(alert => (
            <AlertRow
              key={alert.id}
              alert={alert}
              onAcknowledge={onAcknowledge}
            />
          ))
        )}
      </div>

      {/* Footer count */}
      {filtered.length > 0 && (
        <div style={{
          borderTop: "1px solid #0D4A52",
          paddingTop: 8,
          display: "flex",
          justifyContent: "space-between",
        }}>
          <span style={{
            color: "#E6FEFF20",
            fontSize: 9,
            fontFamily: "monospace",
          }}>
            Showing {filtered.length} of {alerts.length} alerts
          </span>
          <span style={{
            color: "#E6FEFF20",
            fontSize: 9,
            fontFamily: "monospace",
          }}>
            Max 50 stored
          </span>
        </div>
      )}
    </div>
  );
}